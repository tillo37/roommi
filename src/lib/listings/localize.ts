import "server-only";
import { z } from "zod";
import { claudeJson, isClaudeConfigured } from "@/lib/ai/claude";
import { SEED_TITLE_TRANSLATIONS } from "@/lib/data/mock/listing-i18n";
import type { Language, Listing, UiLocale } from "@/lib/domain/types";

/**
 * Listing text (title, description) is written by landlords in Korean or English. Shown to a reader in
 * another language it is: pre-translated (seed demo titles) → cached machine translation (Claude,
 * when ANTHROPIC_API_KEY is set) → the original, flagged so the UI can say so.
 */

export interface ListingTextMeta {
  /** Language the landlord wrote in. */
  source: Language;
  /** Whether the description shown is in the reader's language. */
  descriptionTranslated: boolean;
}

const HANGUL = /[가-힯]/g;

/** Landlords write in Korean or English: mostly-Hangul text is Korean. */
export function detectListingLanguage(text: string): Language {
  const letters = text.replace(/[^\p{L}]/gu, "").length || 1;
  return (text.match(HANGUL)?.length ?? 0) / letters > 0.3 ? "ko" : "en";
}

const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English", ko: "Korean", uz: "Uzbek (Latin script)", ru: "Russian", zh: "Simplified Chinese", vi: "Vietnamese", mn: "Mongolian (Cyrillic script)", ja: "Japanese",
};

const SYSTEM = `You translate Korean rental listings for foreign university students.
Translate naturally and faithfully. Keep numbers, prices, station and place names accurate (romanise Korean place names).
Keep Korean housing terms recognisable: e.g. "하숙 (hasuk)", "반전세 (semi-jeonse)".`;

const globalCache = globalThis as unknown as { __jipListingText?: Map<string, string> };
const cache = (globalCache.__jipListingText ??= new Map<string, string>());

function hash(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
const key = (text: string, to: Language) => `${to}:${hash(text)}:${text.length}`;

async function translateMany(texts: string[], from: Language, to: Language): Promise<void> {
  const missing = [...new Set(texts)].filter((t) => !cache.has(key(t, to)));
  if (!missing.length || !isClaudeConfigured()) return;
  try {
    const out = await claudeJson({
      system: SYSTEM,
      user: `Translate each item from ${LANGUAGE_NAMES[from]} to ${LANGUAGE_NAMES[to]}. Return them in the same order.\n\n${JSON.stringify(missing)}`,
      schema: z.object({ translations: z.array(z.string()) }),
      effort: "low",
      maxTokens: 8000,
    });
    if (out.translations.length !== missing.length) return;
    missing.forEach((t, i) => cache.set(key(t, to), out.translations[i]));
  } catch {
    // Translation is best-effort: fall back to the original text.
  }
}

/** Returns copies of the listings with title (and optionally description) in the reader's language. */
export async function localizeListings(
  listings: Listing[],
  locale: UiLocale,
  opts: { description?: boolean } = {},
): Promise<{ listings: Listing[]; meta: Map<string, ListingTextMeta> }> {
  const sources = new Map(listings.map((l) => [l.id, detectListingLanguage(`${l.title} ${l.description}`)]));
  const toTranslate = listings.filter((l) => sources.get(l.id) !== locale);

  for (const from of ["en", "ko"] as const) {
    const group = toTranslate.filter((l) => sources.get(l.id) === from);
    const texts = group.filter((l) => !SEED_TITLE_TRANSLATIONS[l.id]?.[locale]).map((l) => l.title);
    if (opts.description) texts.push(...group.map((l) => l.description));
    await translateMany(texts, from, locale);
  }

  const meta = new Map<string, ListingTextMeta>();
  const out = listings.map((l) => {
    const source = sources.get(l.id)!;
    if (source === locale) {
      meta.set(l.id, { source, descriptionTranslated: true });
      return l;
    }
    const title = SEED_TITLE_TRANSLATIONS[l.id]?.[locale] ?? cache.get(key(l.title, locale)) ?? l.title;
    const description = cache.get(key(l.description, locale));
    meta.set(l.id, { source, descriptionTranslated: description !== undefined });
    return { ...l, title, description: description ?? l.description };
  });
  return { listings: out, meta };
}
