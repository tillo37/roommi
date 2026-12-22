"use client";

import { sizedPhoto } from "@/lib/photo-url";
import { AlertTriangle, ArrowUp, BookOpen, Check, RefreshCw, Sparkles, TrainFront } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Preferences } from "@/lib/assistant/schema";
import type { AssistantResult } from "@/lib/assistant/service";
import { searchLink } from "@/lib/explore-params";
import { formatWon, monthlyTotal } from "@/lib/domain/money";
import { TERMS } from "@/lib/domain/terms";
import { termExplain, termName } from "@/lib/domain/terms-i18n";
import { PreferenceChips } from "./preference-chips";
import { useReasonText } from "./reason-text";

type Turn = { role: "user"; text: string } | { role: "assistant"; result: AssistantResult };

/** Last few turns as plain text for the server (assistant turns contribute their reply). */
type HistoryTurn = { role: "user" | "assistant"; text: string };

function historyFrom(turns: Turn[]): HistoryTurn[] {
  return turns
    .flatMap((turn): HistoryTurn[] =>
      turn.role === "user"
        ? [{ role: "user" as const, text: turn.text }]
        : turn.result.reply
          ? [{ role: "assistant" as const, text: turn.result.reply }]
          : [],
    )
    .slice(-6)
    .map((h) => ({ ...h, text: h.text.slice(0, 2000) }));
}

function ResultCard({ r, prefs }: { prefs: Preferences; r: AssistantResult["results"][number] }) {
  const t = useTranslations();
  const reason = useReasonText();
  const l = r.listing;
  const fits = r.aiFits?.length ? r.aiFits : r.fits.slice(0, 3).map(reason.fit);
  const watch = r.aiWatchOuts?.length ? r.aiWatchOuts : r.watchOuts.slice(0, 2).map(reason.watch);
  return (
    <article className="overflow-hidden rounded-2xl border bg-card">
      <Link
        href={searchLink("/listings/" + l.id, {
          campus: prefs.anchor?.anchorId ?? undefined,
          moveIn: prefs.moveInDate ?? undefined,
          stay: prefs.leaseMonths === 6 ? "semester" : prefs.leaseMonths === 12 ? "year" : undefined,
        })}
        className="flex gap-3 p-3 outline-none hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- generated SVG placeholders */}
        <img src={sizedPhoto(l.photos[0]?.url ?? "", 200)} alt="" className="size-20 shrink-0 rounded-xl object-cover" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-semibold text-primary">
              {t(`roomType.${l.roomType}`)} · {l.areaLabel}
            </p>
            <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
              {t("assistant.score", { score: r.score })}
            </span>
          </div>
          <p className="line-clamp-1 font-semibold">{l.title}</p>
          <p className="text-sm">
            {l.monthlyRent === 0 ? (
              <>전세 {formatWon(l.deposit)}</>
            ) : (
              <>
                <strong>{formatWon(monthlyTotal(l))}</strong>
                {t("common.perMonth")} · {t("common.deposit")} {formatWon(l.deposit)}
              </>
            )}
          </p>
          {r.commute && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
              <TrainFront className="size-3.5" aria-hidden />
              {t("assistant.commute", { minutes: r.commute.minutes, place: r.commute.place, km: r.commute.km })}
            </p>
          )}
        </div>
      </Link>
      {(fits.length > 0 || watch.length > 0) && (
        <div className="grid gap-3 border-t p-3 text-sm sm:grid-cols-2">
          {fits.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-semibold text-success">{t("assistant.whyFits")}</p>
              <ul className="space-y-1">
                {fits.map((f) => (
                  <li key={f} className="flex gap-1.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {watch.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-semibold text-warning">{t("assistant.watchOut")}</p>
              <ul className="space-y-1">
                {watch.map((w) => (
                  <li key={w} className="flex gap-1.5">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

function AssistantTurn({ result }: { result: AssistantResult }) {
  const t = useTranslations("assistant");
  const locale = useLocale();
  return (
    <div className="space-y-3">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Sparkles className="size-3.5" aria-hidden />
        {result.mode === "claude"
          ? t("poweredByClaude")
          : t("fallbackMode", { reason: t(`fallbackReasons.${result.fallbackReason ?? "no_key"}`) })}
      </p>
      {result.reply && <p className="rounded-2xl rounded-tl-sm bg-muted px-4 py-3 leading-relaxed whitespace-pre-line">{result.reply}</p>}
      {!result.reply && result.terms.length > 0 && (
        <section aria-label={t("termsTitle")} className="space-y-2">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <BookOpen className="size-4" aria-hidden />
            {t("termsTitle")}
          </p>
          {result.terms.map((k) => (
            <div key={k} className="rounded-2xl bg-muted px-4 py-3">
              <p className="font-semibold">
                {TERMS[k].ko} <span className="font-normal text-muted-foreground">· {termName(k, locale)}</span>
              </p>
              <p className="text-sm leading-relaxed">{termExplain(k, locale)}</p>
            </div>
          ))}
        </section>
      )}
      {result.searched &&
        (result.results.length ? (
          <section aria-label={t("results")} className="space-y-2">
            <h2 className="text-sm font-semibold">{t("results")}</h2>
            {result.results.map((r) => (
              <ResultCard prefs={result.preferences} key={r.listing.id} r={r} />
            ))}
          </section>
        ) : (
          <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">{t("noMatches")}</p>
        ))}
    </div>
  );
}

export function AssistantPanel() {
  const t = useTranslations("assistant");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [dirty, setDirty] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, loading]);

  async function call(body: { message: string | null; editedPreferences: Preferences | null }, userText: string | null) {
    setLoading(true);
    setError(false);
    if (userText) setTurns((ts) => [...ts, { role: "user", text: userText }]);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, previous: prefs, history: historyFrom(turns) }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const result = (await res.json()) as AssistantResult;
      setTurns((ts) => [...ts, { role: "assistant", result }]);
      setPrefs(result.preferences);
      setDirty(false);
    } catch {
      if (userText) setInput(userText);
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  function send(text: string) {
    const message = text.trim();
    if (!message || loading) return;
    setInput("");
    void call({ message, editedPreferences: null }, message);
  }

  const examples = [t("examples.e1"), t("examples.e2"), t("examples.e3")];

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 pb-4">
      <header className="space-y-2">
        <h1 className="flex items-center gap-2 font-heading text-2xl font-bold">
          <span className="grid size-9 place-items-center rounded-xl bg-signal/15 text-signal">
            <Sparkles className="size-5" aria-hidden />
          </span>
          {t("title")}
        </h1>
        <p className="text-muted-foreground">{t("intro")}</p>
      </header>

      {turns.length === 0 && (
        <ul className="space-y-2">
          {examples.map((ex, i) => (
            <li key={ex} className="rise" style={{ "--i": i + 1 } as CSSProperties}>
              <button
                type="button"
                onClick={() => send(ex)}
                className="spotlight glass relative w-full rounded-2xl border p-4 text-left text-sm transition-[scale] duration-200 ease-smooth active:scale-[0.98] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                “{ex}”
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-5" aria-live="polite">
        {turns.map((turn, i) =>
          turn.role === "user" ? (
            <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-4 py-3 text-primary-foreground">
              <span className="sr-only">{t("you")}: </span>
              {turn.text}
            </p>
          ) : (
            <AssistantTurn key={i} result={turn.result} />
          ),
        )}
        {loading && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <span aria-hidden className="relative h-0.5 w-16 overflow-hidden rounded-full bg-foreground/15">
              <span className="sweep absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-primary to-signal" />
            </span>
            {t("thinking")}
          </p>
        )}
        {error && <p className="text-sm text-destructive">{t("error")}</p>}
      </div>

      {prefs && (
        <section aria-labelledby="prefs-title" className="space-y-2 rounded-2xl border bg-card p-4">
          <h2 id="prefs-title" className="text-sm font-semibold">
            {t("prefsTitle")}
          </h2>
          <p className="text-xs text-muted-foreground">{t("prefsHint")}</p>
          <PreferenceChips
            preferences={prefs}
            onChange={(p) => {
              setPrefs(p);
              setDirty(true);
            }}
          />
          {dirty && (
            <Button className="h-10" onClick={() => void call({ message: null, editedPreferences: prefs }, null)} disabled={loading}>
              <RefreshCw aria-hidden />
              {t("searchAgain")}
            </Button>
          )}
        </section>
      )}

      <p className="text-xs text-muted-foreground">{t("disclaimer")}</p>
      <div ref={endRef} />

      {/* Composer: solid raised card, pinned within this section; the fade above it is the only see-through part. */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 md:bottom-5"
      >
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-10 h-10 bg-gradient-to-t from-background to-transparent" />
        <div className="rounded-3xl border border-foreground/15 bg-card p-2 shadow-[0_2px_6px_rgb(0_0_0/0.05),0_16px_40px_-16px_rgb(0_0_0/0.25)] transition-[border-color,box-shadow] duration-300 focus-within:border-signal/60 focus-within:ring-4 focus-within:ring-signal/15 dark:border-white/15 dark:shadow-[0_16px_40px_-12px_rgb(0_0_0/0.7)]">
          <label htmlFor="assistant-input" className="sr-only">
            {t("inputLabel")}
          </label>
          <Textarea
            id="assistant-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder={t("placeholder")}
            rows={2}
            maxLength={2000}
            className="max-h-40 min-h-14 resize-none border-0 bg-transparent px-3 pt-2 text-base shadow-none focus-visible:border-0 focus-visible:ring-0 dark:bg-transparent"
          />
          <div className="flex items-center justify-between gap-2 px-1 pt-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-signal/12 px-3 py-1.5 text-xs font-semibold text-signal">
              <Sparkles className="size-3.5" aria-hidden />
              {t("composerChip")}
            </span>
            <span className="flex items-center gap-3">
              <span className="hidden text-xs text-muted-foreground sm:inline">{t("enterHint")}</span>
              <Button
                type="submit"
                size="icon-lg"
                className="size-10 shrink-0 rounded-full"
                disabled={loading || !input.trim()}
                aria-label={t("send")}
              >
                <ArrowUp className="size-5" aria-hidden />
              </Button>
            </span>
          </div>
        </div>
      </form>
    </div>
  );
}
