"use client";

import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { NATIONALITY_CODES, type StudentProfileInput } from "@/lib/domain/student";
import { DEGREE_LEVELS, VISA_TYPES, type DegreeLevel, type StudentProfile, type University, type VisaType } from "@/lib/domain/types";
import { universityName } from "@/lib/domain/universities";

export const selectClass = "h-11 w-full rounded-lg border border-input bg-background px-3 text-base";

/** Form state: money as 만원 strings, optional dates as "" . */
export interface StudentDraft {
  universityId: string;
  degreeLevel: DegreeLevel;
  programStart: string;
  programEnd: string;
  visaType: VisaType;
  nationality: string;
  budgetDeposit: string;
  budgetMonthly: string;
  arrivalDate: string;
  stillAbroad: boolean;
  visaExpiry: string;
}

export function emptyDraft(universityId: string): StudentDraft {
  const year = new Date().getFullYear() + 1;
  return {
    universityId,
    degreeLevel: "master",
    programStart: year + "-03-01",
    programEnd: year + 2 + "-02-28",
    visaType: "D-2",
    nationality: "VN",
    budgetDeposit: "500",
    budgetMonthly: "50",
    arrivalDate: "",
    stillAbroad: true,
    visaExpiry: "",
  };
}

export function draftFrom(p: StudentProfile): StudentDraft {
  return {
    universityId: p.universityId,
    degreeLevel: p.degreeLevel,
    programStart: p.programStart,
    programEnd: p.programEnd,
    visaType: p.visaType,
    nationality: p.nationality,
    budgetDeposit: String(Math.round(p.budgetDeposit / 10_000)),
    budgetMonthly: String(Math.round(p.budgetMonthly / 10_000)),
    arrivalDate: p.arrivalDate ?? "",
    stillAbroad: p.stillAbroad,
    visaExpiry: p.visaExpiry ?? "",
  };
}

export function draftToInput(d: StudentDraft): StudentProfileInput {
  const manwon = (s: string) => (s.trim() === "" ? NaN : Number(s) * 10_000);
  return {
    universityId: d.universityId,
    degreeLevel: d.degreeLevel,
    programStart: d.programStart,
    programEnd: d.programEnd,
    visaType: d.visaType,
    nationality: d.nationality as StudentProfileInput["nationality"],
    budgetDeposit: manwon(d.budgetDeposit),
    budgetMonthly: manwon(d.budgetMonthly),
    arrivalDate: d.arrivalDate || null,
    stillAbroad: d.stillAbroad,
    visaExpiry: d.visaExpiry || null,
  };
}

export function useFieldError(errors: Record<string, string[]>) {
  const t = useTranslations("student.errors");
  return (key: string): string | undefined => {
    const code = errors[key]?.[0];
    if (!code) return undefined;
    return code === "end_before_start" || code === "too_short" || code === "not_found" ? t(code) : t("invalid");
  };
}

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function useNationalityName() {
  const locale = useLocale();
  const t = useTranslations("student");
  const names = new Intl.DisplayNames([locale, "en"], { type: "region" });
  return (code: string) => (code === "ZZ" ? t("otherNationality") : (names.of(code) ?? code));
}

export function StudentFields({
  value,
  onChange,
  universities,
  errors,
  showVisaExpiry,
}: {
  value: StudentDraft;
  onChange: (next: StudentDraft) => void;
  universities: University[];
  errors: Record<string, string[]>;
  showVisaExpiry?: boolean;
}) {
  const t = useTranslations("student");
  const locale = useLocale();
  const fieldError = useFieldError(errors);
  const nationalityName = useNationalityName();
  const set = <K extends keyof StudentDraft>(k: K, v: StudentDraft[K]) => onChange({ ...value, [k]: v });
  const aria = (k: string) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-error` } : {});
  const cities = [...new Set(universities.map((u) => u.city))];

  return (
    <div className="space-y-4">
      <Field id="universityId" label={t("university")} error={fieldError("universityId")}>
        <select
          id="universityId"
          className={selectClass}
          value={value.universityId}
          onChange={(e) => set("universityId", e.target.value)}
          {...aria("universityId")}
        >
          {cities.map((city) => (
            <optgroup key={city} label={city}>
              {universities
                .filter((u) => u.city === city)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {universityName(u, locale)}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="degreeLevel" label={t("degree")}>
          <select
            id="degreeLevel"
            className={selectClass}
            value={value.degreeLevel}
            onChange={(e) => set("degreeLevel", e.target.value as DegreeLevel)}
          >
            {DEGREE_LEVELS.map((d) => (
              <option key={d} value={d}>
                {t(`degrees.${d}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field id="nationality" label={t("nationality")}>
          <select id="nationality" className={selectClass} value={value.nationality} onChange={(e) => set("nationality", e.target.value)}>
            {NATIONALITY_CODES.map((c) => (
              <option key={c} value={c}>
                {nationalityName(c)}
              </option>
            ))}
          </select>
        </Field>
        <Field id="programStart" label={t("programStart")} error={fieldError("programStart")}>
          <Input
            id="programStart"
            type="date"
            value={value.programStart}
            onChange={(e) => set("programStart", e.target.value)}
            className="h-11"
            {...aria("programStart")}
          />
        </Field>
        <Field id="programEnd" label={t("programEnd")} hint={t("programEndHint")} error={fieldError("programEnd")}>
          <Input
            id="programEnd"
            type="date"
            value={value.programEnd}
            onChange={(e) => set("programEnd", e.target.value)}
            className="h-11"
            {...aria("programEnd")}
          />
        </Field>
        <Field id="visaType" label={t("visa")} hint={t("visaHint")}>
          <select
            id="visaType"
            className={selectClass}
            value={value.visaType}
            onChange={(e) => set("visaType", e.target.value as VisaType)}
          >
            {VISA_TYPES.map((v) => (
              <option key={v} value={v}>
                {v === "other" ? t("visaOther") : v}
              </option>
            ))}
          </select>
        </Field>
        {showVisaExpiry && (
          <Field id="visaExpiry" label={t("visaExpiry")} hint={t("visaExpiryHint")} error={fieldError("visaExpiry")}>
            <Input
              id="visaExpiry"
              type="date"
              value={value.visaExpiry}
              onChange={(e) => set("visaExpiry", e.target.value)}
              className="h-11"
            />
          </Field>
        )}
      </div>
      <fieldset className="grid grid-cols-2 gap-4">
        <legend className="mb-1.5 text-sm font-medium">{t("budget")}</legend>
        <Field id="budgetDeposit" label={t("budgetDeposit")} error={fieldError("budgetDeposit")}>
          <Input
            id="budgetDeposit"
            inputMode="numeric"
            value={value.budgetDeposit}
            onChange={(e) => set("budgetDeposit", e.target.value.replace(/\D/g, ""))}
            className="h-11"
            {...aria("budgetDeposit")}
          />
        </Field>
        <Field id="budgetMonthly" label={t("budgetMonthly")} error={fieldError("budgetMonthly")}>
          <Input
            id="budgetMonthly"
            inputMode="numeric"
            value={value.budgetMonthly}
            onChange={(e) => set("budgetMonthly", e.target.value.replace(/\D/g, ""))}
            className="h-11"
            {...aria("budgetMonthly")}
          />
        </Field>
      </fieldset>
      <div className="flex items-center justify-between gap-4 rounded-xl bg-muted/60 p-3">
        <Label htmlFor="stillAbroad">{t("stillAbroad")}</Label>
        <Switch id="stillAbroad" checked={value.stillAbroad} onCheckedChange={(v) => set("stillAbroad", v)} />
      </div>
      <Field id="arrivalDate" label={t("arrivalDate")} hint={t("arrivalHint")} error={fieldError("arrivalDate")}>
        <Input
          id="arrivalDate"
          type="date"
          value={value.arrivalDate}
          onChange={(e) => set("arrivalDate", e.target.value)}
          className="h-11"
        />
      </Field>
    </div>
  );
}
