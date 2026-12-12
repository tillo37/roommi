"use client";
import { parseExploreParams } from "@/lib/explore-params";

import { ArrowUpDown, GraduationCap, Search, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { Term } from "@/components/common/term";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { COMMUTE_STEPS, DISTRICT_KEYS, SORTS } from "@/lib/explore-params";
import { FOREIGNER_FLAGS, ROOM_TYPES } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

const DEPOSIT_STEPS = [0, 100, 300, 500, 1000, 2000, 5000];
const RENT_STEPS = [0, 30, 40, 50, 60, 80, 100];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-10 rounded-full border px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}

function toggleIn(list: string[], v: string): string[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

export interface CampusOption {
  id: string;
  name: string;
  city: string;
}

function SwitchRow({
  id,
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="space-y-0.5">
        <Label htmlFor={id} className="text-sm">
          {label}
        </Label>
        {hint && (
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} aria-describedby={hint ? `${id}-hint` : undefined} />
    </div>
  );
}

export function ExploreFilters({
  activeCount,
  resultCount,
  campuses,
  campusId,
  ownCampusId,
  programEnd,
  defaultSort = "newest",
}: {
  activeCount: number;
  resultCount: number;
  campuses: CampusOption[];
  /** Campus commutes are measured to (picked or the student's own). */
  campusId: string | null;
  ownCampusId: string | null;
  /** The student's program end; null when there's no student profile. */
  programEnd: string | null;
  /** Sort used when the URL has none (commute when a campus is known). */
  defaultSort?: string;
}) {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(sp.get("q") ?? "");

  const csv = (key: string) => (sp.get(key) ? sp.get(key)!.split(",") : []);
  const draftFromUrl = () => ({
    maxDeposit: sp.get("maxDeposit") ?? "",
    maxRent: sp.get("maxRent") ?? "",
    d: csv("d"),
    types: csv("types"),
    flags: csv("flags"),
    moveIn: parseExploreParams(Object.fromEntries(sp)).filter.moveInBy ?? "",
    stay: sp.get("stay") ?? "",
    noBanjiha: sp.get("noBanjiha") === "1",
    jeonse: sp.get("jeonse") !== "0",
    commute: sp.get("commute") ?? "",
    fit: sp.get("fit") === "1",
    furnished: sp.get("furnished") === "1",
    verified: sp.get("verified") === "1",
  });
  const [draft, setDraft] = useState(draftFromUrl);

  // Keep the search box in sync when navigating back/forward.
  useEffect(() => setQ(sp.get("q") ?? ""), [sp]);

  function push(update: Record<string, string | null>) {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(update)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  }

  function applyDraft() {
    push({
      maxDeposit: draft.maxDeposit || null,
      maxRent: draft.maxRent || null,
      d: draft.d.join(",") || null,
      types: draft.types.join(",") || null,
      flags: draft.flags.join(",") || null,
      stay: draft.stay || null,
      moveIn: draft.moveIn || null,
      noBanjiha: draft.noBanjiha ? "1" : null,
      jeonse: draft.jeonse ? null : "0",
      commute: draft.commute || null,
      fit: draft.fit ? "1" : null,
      furnished: draft.furnished ? "1" : null,
      verified: draft.verified ? "1" : null,
    });
    setOpen(false);
  }

  function resetDraft() {
    setDraft({
      stay: "",
      maxDeposit: "",
      maxRent: "",
      d: [],
      types: [],
      flags: [],
      moveIn: "",
      noBanjiha: false,
      jeonse: true,
      commute: "",
      fit: false,
      furnished: false,
      verified: false,
    });
  }

  const sort = sp.get("sort") ?? defaultSort;
  const cities = [...new Set(campuses.map((c) => c.city))];

  return (
    <div className="flex flex-col gap-3">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          push({ q: q.trim() || null });
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("explore.searchPlaceholder")}
          aria-label={t("explore.searchPlaceholder")}
          className="h-12 rounded-2xl bg-card pl-11 text-base shadow-xs"
        />
      </form>

      <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1">
        <Sheet
          open={open}
          onOpenChange={(next) => {
            if (next) setDraft(draftFromUrl());
            setOpen(next);
          }}
        >
          <SheetTrigger
            render={
              <Button variant="outline" className="h-10 shrink-0 rounded-full px-4">
                <SlidersHorizontal aria-hidden />
                {t("explore.filters")}
                {activeCount > 0 && (
                  <span className="ml-0.5 grid size-5 place-items-center rounded-full bg-primary text-[11px] text-primary-foreground">
                    {activeCount}
                  </span>
                )}
              </Button>
            }
          />
          <SheetContent side="bottom" className="max-h-[88dvh] rounded-t-3xl">
            <SheetHeader>
              <SheetTitle>{t("explore.filters")}</SheetTitle>
            </SheetHeader>
            <div className="flex-1 space-y-6 overflow-y-auto px-4 pb-4">
              <fieldset className="space-y-2" disabled={!campusId}>
                <legend className="text-sm font-semibold">{t("explore.commuteTo")}</legend>
                {!campusId && <p className="text-xs text-muted-foreground">{t("explore.commuteNeedsCampus")}</p>}
                <div className="flex flex-wrap gap-2">
                  {[0, ...COMMUTE_STEPS].map((v) => (
                    <Chip
                      key={v}
                      active={(draft.commute || "0") === String(v)}
                      onClick={() => setDraft({ ...draft, commute: v ? String(v) : "" })}
                    >
                      {v ? t("explore.commuteMax", { minutes: v }) : t("explore.any")}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <SwitchRow
                id="fit"
                label={t("explore.fitsProgram")}
                hint={programEnd ? t("explore.fitsProgramHint", { end: programEnd }) : t("explore.fitsProgramNeedsProfile")}
                checked={draft.fit}
                disabled={!programEnd}
                onChange={(v) => setDraft({ ...draft, fit: v })}
              />
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">
                  {t("explore.maxDeposit")} (<Term k="deposit" />)
                </legend>
                <div className="flex flex-wrap gap-2">
                  {DEPOSIT_STEPS.map((v) => (
                    <Chip
                      key={v}
                      active={(draft.maxDeposit || "0") === String(v)}
                      onClick={() => setDraft({ ...draft, maxDeposit: v ? String(v) : "" })}
                    >
                      {v ? `≤ ${v.toLocaleString()}만` : t("explore.any")}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">
                  {t("explore.maxRent")} (<Term k="monthlyRent" />)
                </legend>
                <div className="flex flex-wrap gap-2">
                  {RENT_STEPS.map((v) => (
                    <Chip
                      key={v}
                      active={(draft.maxRent || "0") === String(v)}
                      onClick={() => setDraft({ ...draft, maxRent: v ? String(v) : "" })}
                    >
                      {v ? `≤ ${v}만` : t("explore.any")}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">{t("explore.area")}</legend>
                <div className="flex flex-wrap gap-2">
                  {DISTRICT_KEYS.map((d) => (
                    <Chip key={d} active={draft.d.includes(d)} onClick={() => setDraft({ ...draft, d: toggleIn(draft.d, d) })}>
                      {t(`districts.${d}`)}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">{t("explore.roomTypes")}</legend>
                <div className="flex flex-wrap gap-2">
                  {ROOM_TYPES.map((r) => (
                    <Chip key={r} active={draft.types.includes(r)} onClick={() => setDraft({ ...draft, types: toggleIn(draft.types, r) })}>
                      {t(`roomType.${r}`)}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">{t("explore.foreignerFriendly")}</legend>
                <div className="flex flex-wrap gap-2">
                  {FOREIGNER_FLAGS.map((f) => (
                    <Chip key={f} active={draft.flags.includes(f)} onClick={() => setDraft({ ...draft, flags: toggleIn(draft.flags, f) })}>
                      {t(`flags.${f}`)}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <div className="space-y-2">
                <Label htmlFor="moveIn" className="text-sm font-semibold">
                  {t("explore.moveInBy")}
                </Label>
                <Input
                  id="moveIn"
                  type="date"
                  value={draft.moveIn}
                  onChange={(e) => setDraft({ ...draft, moveIn: e.target.value })}
                  className="h-11 w-full"
                />
              </div>
              <SwitchRow
                id="furnished"
                label={t("explore.furnishedOnly")}
                checked={draft.furnished}
                onChange={(v) => setDraft({ ...draft, furnished: v })}
              />
              <SwitchRow
                id="verified"
                label={t("explore.verifiedLandlordOnly")}
                checked={draft.verified}
                onChange={(v) => setDraft({ ...draft, verified: v })}
              />
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="noBanjiha" className="text-sm">
                  {t("explore.excludeBanjiha")}
                </Label>
                <Switch id="noBanjiha" checked={draft.noBanjiha} onCheckedChange={(v) => setDraft({ ...draft, noBanjiha: v })} />
              </div>
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="jeonse" className="text-sm">
                  {t("explore.includeJeonse")}
                </Label>
                <Switch id="jeonse" checked={draft.jeonse} onCheckedChange={(v) => setDraft({ ...draft, jeonse: v })} />
              </div>
            </div>
            <SheetFooter className="flex-row gap-2 border-t pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Button variant="outline" className="h-12 flex-1 rounded-xl" onClick={resetDraft}>
                {t("common.reset")}
              </Button>
              <Button className="h-12 flex-[2] rounded-xl text-base" onClick={applyDraft}>
                {t("common.apply")}
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>

        {sp.get("stay") && (
          <button onClick={() => push({ stay: null })} className="shrink-0 rounded-full bg-accent px-3 py-2 text-sm">
            {t(sp.get("stay") === "year" ? "home.stayYear" : sp.get("stay") === "semester" ? "home.staySemester" : "home.stayGraduation")} ×
          </button>
        )}
        <label
          className={cn(
            "relative inline-flex h-10 max-w-60 shrink-0 items-center rounded-full border pr-3 pl-9 text-sm font-medium",
            campusId ? "border-primary/40 bg-accent text-accent-foreground" : "bg-background",
          )}
        >
          <GraduationCap className="pointer-events-none absolute left-3 size-4" aria-hidden />
          <span className="sr-only">{t("explore.campus")}</span>
          <select
            value={campusId ?? ""}
            onChange={(e) => {
              const v = e.target.value;
              push({
                campus: v === ownCampusId ? null : v || "any",
                ...(v ? {} : { commute: null, sort: sort === "commute_asc" ? null : sp.get("sort") }),
              });
            }}
            className="h-full w-full truncate appearance-none bg-transparent pr-1 outline-none"
          >
            <option value="">{t("home.anyUniversity")}</option>
            {cities.map((city) => (
              <optgroup key={city} label={city}>
                {campuses
                  .filter((c) => c.city === city)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label className="relative inline-flex h-10 shrink-0 items-center rounded-full border bg-background pr-3 pl-9 text-sm font-medium">
          <ArrowUpDown className="pointer-events-none absolute left-3 size-4 text-muted-foreground" aria-hidden />
          <span className="sr-only">{t("explore.sort")}</span>
          <select
            value={sort}
            onChange={(e) => push({ sort: e.target.value === defaultSort ? null : e.target.value })}
            className="h-full appearance-none bg-transparent pr-1 outline-none"
          >
            {SORTS.filter((s) => s !== "commute_asc" || campusId).map((s) => (
              <option key={s} value={s}>
                {t(`explore.sortOptions.${s}`)}
              </option>
            ))}
          </select>
        </label>

        {[
          ...(programEnd ? [{ key: "fit", label: t("explore.fitsProgram"), on: sp.get("fit") === "1" }] : []),
          { key: "furnished", label: t("explore.furnishedOnly"), on: sp.get("furnished") === "1" },
          { key: "flags", value: "goodForSharing", label: t("flags.goodForSharing"), on: csv("flags").includes("goodForSharing") },
          { key: "noBanjiha", label: t("explore.excludeBanjiha"), on: sp.get("noBanjiha") === "1" },
        ].map((chip: { key: string; value?: string; label: string; on: boolean }) => (
          <button
            key={`${chip.key}-${chip.value ?? ""}`}
            type="button"
            aria-pressed={chip.on}
            onClick={() => {
              if (chip.key !== "flags") push({ [chip.key]: chip.on ? null : "1" });
              else push({ flags: toggleIn(csv("flags"), chip.value!).join(",") || null });
            }}
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-1 rounded-full border px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              chip.on ? "border-primary bg-accent text-accent-foreground" : "bg-background hover:bg-muted",
            )}
          >
            {chip.label}
            {chip.on && <X className="size-3.5" aria-hidden />}
          </button>
        ))}
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {pending ? t("common.loading") : t("explore.results", { count: resultCount })}
      </p>
    </div>
  );
}
