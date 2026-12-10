import "server-only";
import { z } from "zod";
import { ClaudeUnavailableError, claudeJson, isClaudeConfigured, type ClaudeFailure } from "@/lib/ai/claude";
import type { ListingFilter, Repository } from "@/lib/data/repository";
import { ANCHORS } from "@/lib/domain/geo";
import { formatManwon } from "@/lib/domain/money";
import { findTermsInText, type TermKey } from "@/lib/domain/terms";
import type { Listing } from "@/lib/domain/types";
import { extractPreferencesByRules } from "./extract-rules";
import { rankListings, type RankedListing } from "./rank";
import {
  EMPTY_PREFERENCES,
  hasSearchCriteria,
  mergePreferences,
  normalizePreferences,
  preferencesSchema,
  type Preferences,
} from "./schema";

/** Recent conversation, oldest first, so follow-ups ("cheaper ones?", "is #2 safe?") keep context. */
export interface HistoryTurn {
  role: "user" | "assistant";
  text: string;
}

export interface AssistantResult {
  mode: "claude" | "rules";
  /** Why rules mode was used (null when Claude answered). */
  fallbackReason: ClaudeFailure | null;
  preferences: Preferences;
  results: Array<{
    listing: Pick<Listing, "id" | "title" | "roomType" | "areaLabel" | "deposit" | "monthlyRent" | "maintenanceFee" | "photos" | "sizeM2" | "floor" | "isSemiBasement">;
    score: number;
    commute: RankedListing["commute"];
    fits: RankedListing["fits"];
    watchOuts: RankedListing["watchOuts"];
    /** Natural-language explanations from Claude, in the user's language (absent in rules mode). */
    aiFits?: string[];
    aiWatchOuts?: string[];
  }>;
  /** Short assistant message (Claude mode) — answers questions and summarises the results. */
  reply: string | null;
  /** Glossary terms relevant to the question (rules mode answers with these). */
  terms: TermKey[];
  searched: boolean;
}

const SYSTEM_EXTRACT = `You turn a foreign tenant's housing request in Korea into structured search preferences.
The message can be in any language and may mix Korean terms (보증금 deposit, 월세 monthly rent, 관리비 maintenance fee, 반지하 semi-basement, 전세 jeonse, 원룸, 투룸, 오피스텔, 쉐어하우스, 고시원).
Rules:
- Money is KRW. 1만 = 10,000 KRW; 1억 = 100,000,000 KRW. "500만 deposit" → maxDeposit 5000000; "45만 monthly" → maxMonthlyRent 450000.
- Map "no 반지하 / not basement" to dealBreakers "semi_basement". Only add deal-breakers the user rejects.
- anchor: the school/workplace they commute to. Use anchorId from this list when it matches, else null:
${ANCHORS.map((a) => `  ${a.id}: ${a.name} (${a.nameKo})`).join("\n")}
- moveInDate: YYYY-MM-DD. A bare month means the 1st of its next occurrence on or after today.
- If they ask about rental concepts or risks, set question; otherwise null.
- If previous preferences are given, return the full UPDATED preferences (keep earlier values unless the user changes them).
- recentConversation (oldest first) is context only: use it to resolve references like "cheaper", "that area", "the second one".
- Leave fields null/empty when not mentioned. Never invent budgets.`;

const SYSTEM_EXPLAIN = `You are Roommi's housing assistant for foreigners renting in Korea. You get the tenant's message, their structured preferences and a ranked shortlist computed by the app.
Write in the SAME language the tenant used (if they mixed languages, use the non-Korean one unless they wrote mostly Korean).
- recentConversation (oldest first) gives context for follow-up questions such as "which of those is closest?"; answer them using the shortlist.
- reply: 1–4 short sentences. Summarise the shortlist honestly. If they asked a question about Korean rental concepts or risks (보증금, 전세, 관리비, 반지하, 확정일자, 전입신고 …), answer it plainly and accurately first. Flag real risks (e.g. jeonse on a property with loans, very high deposit). End with a short note that this is informational, not legal advice, when you discuss legal/financial risk.
- items: for each listing id given, up to 3 "fits" and up to 2 "watchOuts", each under 90 characters, grounded ONLY in the data provided (never invent facts). Mention concrete numbers when useful, e.g. "관리비 is 33% of rent" or "Ground floor — check humidity".`;

const explainSchema = z.object({
  reply: z.string(),
  items: z.array(z.object({ listingId: z.string(), fits: z.array(z.string()), watchOuts: z.array(z.string()) })),
});

function toFilter(p: Preferences): ListingFilter {
  // Loose pre-filter in the data layer; precise scoring happens in rankListings.
  return {
    maxDeposit: p.maxDeposit !== null ? Math.round(p.maxDeposit * 1.1) : undefined,
    maxMonthlyRent: p.maxMonthlyRent !== null ? Math.round(p.maxMonthlyRent * 1.1) : undefined,
    roomTypes: p.roomTypes.length ? p.roomTypes : undefined,
    excludeSemiBasement: p.dealBreakers.includes("semi_basement") || undefined,
    includeJeonse: p.dealBreakers.includes("jeonse") ? false : undefined,
  };
}

function compactListing(r: RankedListing) {
  const l = r.listing;
  return {
    id: l.id,
    title: l.title,
    type: l.roomType,
    area: l.areaLabel,
    deposit: `${formatManwon(l.deposit)} KRW`,
    monthlyRent: l.monthlyRent ? `${formatManwon(l.monthlyRent)} KRW` : "jeonse (no monthly rent)",
    maintenanceFee: `${formatManwon(l.maintenanceFee)} KRW, covers: ${l.maintenanceIncludes.join(", ") || "nothing"}`,
    sizeM2: l.sizeM2,
    floor: l.isSemiBasement ? "semi-basement" : `${l.floor} of ${l.totalFloors}`,
    availableFrom: l.availableFrom,
    minLeaseMonths: l.minLeaseMonths,
    foreignerFlags: l.flags,
    checklist: l.checklist,
    commute: r.commute ? `~${r.commute.minutes} min to ${r.commute.place} (straight-line estimate)` : null,
    score: r.score,
    ruleFits: r.fits.map((f) => f.code),
    ruleWatchOuts: r.watchOuts.map((w) => w.code),
  };
}

export async function runAssistant(
  repo: Repository,
  input: {
    message: string | null;
    previous: Preferences | null;
    editedPreferences: Preferences | null;
    history?: HistoryTurn[];
    today: string;
  },
): Promise<AssistantResult> {
  const useClaude = isClaudeConfigured();
  let mode: AssistantResult["mode"] = useClaude ? "claude" : "rules";
  let fallbackReason: ClaudeFailure | null = useClaude ? null : "no_key";
  const recentConversation = (input.history ?? []).slice(-6);
  const previous = input.previous ?? EMPTY_PREFERENCES;

  // 1. Preferences: user-edited chips win; else extract from the message.
  let preferences: Preferences;
  if (input.editedPreferences) {
    preferences = normalizePreferences(input.editedPreferences);
  } else if (input.message) {
    const ruleBased = mergePreferences(previous, extractPreferencesByRules(input.message, input.today));
    preferences = ruleBased;
    if (useClaude) {
      try {
        const extracted = await claudeJson({
          system: SYSTEM_EXTRACT,
          user: JSON.stringify({ today: input.today, recentConversation, previousPreferences: input.previous, message: input.message }),
          schema: preferencesSchema,
        });
        preferences = normalizePreferences(extracted);
      } catch (e) {
        if (!(e instanceof ClaudeUnavailableError)) throw e;
        mode = "rules";
        fallbackReason = e.reason;
      }
    }
  } else {
    preferences = previous;
  }

  // 2. Query + rank (deterministic, testable).
  const searched = hasSearchCriteria(preferences);
  const ranked = searched ? rankListings(await repo.listListings(toFilter(preferences)), preferences, 6) : [];
  const terms = findTermsInText(`${input.message ?? ""} ${preferences.question ?? ""}`);

  const results: AssistantResult["results"] = ranked.map((r) => ({
    listing: {
      id: r.listing.id, title: r.listing.title, roomType: r.listing.roomType, areaLabel: r.listing.areaLabel,
      deposit: r.listing.deposit, monthlyRent: r.listing.monthlyRent, maintenanceFee: r.listing.maintenanceFee,
      photos: r.listing.photos.slice(0, 1), sizeM2: r.listing.sizeM2, floor: r.listing.floor, isSemiBasement: r.listing.isSemiBasement,
    },
    score: r.score,
    commute: r.commute,
    fits: r.fits,
    watchOuts: r.watchOuts,
  }));

  // 3. Natural-language explanations (Claude only).
  let reply: string | null = null;
  if (mode === "claude" && input.message && (ranked.length || preferences.question)) {
    try {
      const explained = await claudeJson({
        system: SYSTEM_EXPLAIN,
        user: JSON.stringify({ recentConversation, message: input.message, preferences, shortlist: ranked.slice(0, 5).map(compactListing) }),
        schema: explainSchema,
        effort: "low",
      });
      reply = explained.reply;
      for (const item of explained.items) {
        const target = results.find((r) => r.listing.id === item.listingId);
        if (target) {
          target.aiFits = item.fits.slice(0, 3);
          target.aiWatchOuts = item.watchOuts.slice(0, 2);
        }
      }
    } catch (e) {
      if (!(e instanceof ClaudeUnavailableError)) throw e;
      // Preferences came from Claude, only the prose failed: keep claude mode, show rule-based reasons.
    }
  }

  return { mode, fallbackReason, preferences, results, reply, terms, searched };
}
