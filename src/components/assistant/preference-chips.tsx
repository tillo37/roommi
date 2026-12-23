"use client";

import { Pencil, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useDateText } from "@/components/common/use-date-text";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import type { Preferences } from "@/lib/assistant/schema";
import { formatManwon } from "@/lib/domain/money";
import { getAnchor } from "@/lib/domain/geo";

type NumericKey = "maxDeposit" | "maxMonthlyRent" | "maxCommuteMinutes";

interface Chip {
  id: string;
  label: string;
  remove: () => Preferences;
  edit?: { key: NumericKey; value: number; unit: "manwon" | "minutes" };
  tone?: "negative";
}

function NumericEditor({ chip, onChange }: { chip: Chip & { edit: NonNullable<Chip["edit"]> }; onChange: (p: Preferences) => void; }) {
  const t = useTranslations("assistant");
  const toDisplay = (v: number) => (chip.edit.unit === "manwon" ? Math.round(v / 10_000) : v);
  const [value, setValue] = useState(String(toDisplay(chip.edit.value)));
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={`${t("editValue")}: ${chip.label}`}
        className="grid size-7 place-items-center rounded-full hover:bg-background/60"
      >
        <Pencil className="size-3.5" aria-hidden />
      </PopoverTrigger>
      <PopoverContent className="w-56 p-3">
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(value);
            if (!Number.isFinite(n) || n <= 0) return;
            const next = chip.remove();
            onChange({ ...next, [chip.edit.key]: chip.edit.unit === "manwon" ? n * 10_000 : n });
            setOpen(false);
          }}
        >
          <label className="text-xs text-muted-foreground" htmlFor={`edit-${chip.id}`}>
            {chip.edit.unit === "manwon" ? t("inManwon") : "min"}
          </label>
          <Input id={`edit-${chip.id}`} inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))} className="h-10" />
          <Button type="submit" className="h-9">OK</Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

export function PreferenceChips({ preferences, onChange }: { preferences: Preferences; onChange: (p: Preferences) => void }) {
  const t = useTranslations();
  const formatDate = useDateText();
  const p = preferences;
  const chips: Chip[] = [];
  if (p.maxDeposit !== null)
    chips.push({ id: "dep", label: t("assistant.chip.maxDeposit", { value: `₩${formatManwon(p.maxDeposit)}` }), remove: () => ({ ...p, maxDeposit: null }), edit: { key: "maxDeposit", value: p.maxDeposit, unit: "manwon" } });
  if (p.maxMonthlyRent !== null)
    chips.push({ id: "rent", label: t("assistant.chip.maxMonthlyRent", { value: `₩${formatManwon(p.maxMonthlyRent)}` }), remove: () => ({ ...p, maxMonthlyRent: null }), edit: { key: "maxMonthlyRent", value: p.maxMonthlyRent, unit: "manwon" } });
  if (p.anchor) {
    const known = p.anchor.anchorId ? getAnchor(p.anchor.anchorId) : null;
    chips.push({ id: "anchor", label: t("assistant.chip.anchor", { place: known?.name ?? p.anchor.name }), remove: () => ({ ...p, anchor: null }) });
  }
  if (p.maxCommuteMinutes !== null)
    chips.push({ id: "commute", label: t("assistant.chip.maxCommute", { minutes: p.maxCommuteMinutes }), remove: () => ({ ...p, maxCommuteMinutes: null }), edit: { key: "maxCommuteMinutes", value: p.maxCommuteMinutes, unit: "minutes" } });
  if (p.moveInDate)
    chips.push({ id: "movein", label: t("assistant.chip.moveIn", { date: formatDate(new Date(`${p.moveInDate}T00:00:00`), { month: "short", day: "numeric", year: "numeric" }) }), remove: () => ({ ...p, moveInDate: null }) });
  if (p.leaseMonths !== null) chips.push({ id: "lease", label: t("assistant.leaseMonths", { months: p.leaseMonths }), remove: () => ({ ...p, leaseMonths: null }) });
  for (const r of p.roomTypes) chips.push({ id: `rt-${r}`, label: t(`roomType.${r}`), remove: () => ({ ...p, roomTypes: p.roomTypes.filter((x) => x !== r) }) });
  for (const m of p.mustHaves) chips.push({ id: `mh-${m}`, label: t("assistant.chip.mustHave", { item: t(`assistant.mustHave.${m}`) }), remove: () => ({ ...p, mustHaves: p.mustHaves.filter((x) => x !== m) }) });
  for (const d of p.dealBreakers) chips.push({ id: `db-${d}`, label: t("assistant.chip.dealBreaker", { item: t(`assistant.dealBreaker.${d}`) }), remove: () => ({ ...p, dealBreakers: p.dealBreakers.filter((x) => x !== d) }), tone: "negative" });
  for (const f of p.flags) chips.push({ id: `fl-${f}`, label: t(`flags.${f}`), remove: () => ({ ...p, flags: p.flags.filter((x) => x !== f) }) });

  if (!chips.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {chips.map((chip) => (
        <li
          key={chip.id}
          className={
            chip.tone === "negative"
              ? "inline-flex h-9 items-center gap-0.5 rounded-full bg-destructive/10 pr-1 pl-3 text-sm font-medium text-destructive"
              : "inline-flex h-9 items-center gap-0.5 rounded-full bg-accent pr-1 pl-3 text-sm font-medium text-accent-foreground"
          }
        >
          {chip.label}
          {chip.edit && <NumericEditor chip={chip as Chip & { edit: NonNullable<Chip["edit"]> }} onChange={onChange} />}
          <button
            type="button"
            onClick={() => onChange(chip.remove())}
            aria-label={t("assistant.removeChip", { label: chip.label })}
            className="grid size-7 place-items-center rounded-full hover:bg-background/60"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}
