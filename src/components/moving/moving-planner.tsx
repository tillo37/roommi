"use client";

import { Calculator, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { requestMovingQuotes } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatManwon } from "@/lib/domain/money";
import { LANGUAGES, type Language } from "@/lib/domain/types";
import { DISTANCES, HOME_SIZES, MOVE_SERVICES, estimateMove, type Distance, type HomeSize, type MoveService } from "@/lib/moving/estimate";
import { cn } from "@/lib/utils";

const selectClass = "h-11 w-full rounded-lg border border-input bg-background px-3 text-base";

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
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

export function MovingPlanner({
  leaseId,
  defaultFrom,
  defaultLanguage,
  minDate,
}: {
  leaseId: string | null;
  defaultFrom: string;
  defaultLanguage: Language;
  minDate: string;
}) {
  const t = useTranslations("moving");
  const tl = useTranslations("languages");
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [size, setSize] = useState<HomeSize>("one_room");
  const [service, setService] = useState<MoveService>("semi_packing");
  const [distance, setDistance] = useState<Distance>("same_city");
  const [floors, setFloors] = useState("0");
  const [date, setDate] = useState(minDate);
  const [storageDays, setStorageDays] = useState("7");
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState("");
  const [language, setLanguage] = useState<Language>(defaultLanguage);
  const [note, setNote] = useState("");

  const floorsNum = Math.max(0, Number(floors) || 0);
  const storageNum = Math.max(1, Number(storageDays) || 1);
  const estimate = useMemo(
    () =>
      date >= minDate
        ? estimateMove({ service, size, distance, floorsWithoutElevator: floorsNum, date, storageDays: service === "storage" ? storageNum : undefined })
        : null,
    [service, size, distance, floorsNum, date, storageNum, minDate],
  );

  const err = (k: string) => {
    const code = errors[k]?.[0];
    if (!code) return undefined;
    return code === "past" ? t("request.errors.past") : t("request.errors.invalid");
  };
  const aria = (k: string) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

  function submit() {
    startTransition(async () => {
      const res = await requestMovingQuotes({
        leaseId,
        fromAddress: from,
        toAddress: to,
        moveDate: date,
        homeSize: size,
        service,
        distance,
        floorsWithoutElevator: floorsNum,
        storageDays: service === "storage" ? storageNum : null,
        contactLanguage: language,
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      if (res.ok) {
        setErrors({});
        setTo("");
        setNote("");
        toast.success(t("request.sent"));
      } else {
        setErrors(res.fieldErrors);
        toast.error(t("request.errors.invalid"));
      }
    });
  }

  return (
    <form
      className="grid gap-5 lg:grid-cols-[1fr_20rem]"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      noValidate
    >
      <div className="space-y-5">
        <fieldset className="space-y-4 rounded-3xl border bg-card p-5">
          <legend className="sr-only">{t("estimator.title")}</legend>
          <p aria-hidden className="flex items-center gap-2 font-heading text-lg font-bold">
            <Calculator className="size-5 text-primary" />
            {t("estimator.title")}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="mv-size" label={t("estimator.size")}>
              <select id="mv-size" className={selectClass} value={size} onChange={(e) => setSize(e.target.value as HomeSize)}>
                {HOME_SIZES.map((s) => (
                  <option key={s} value={s}>{t(`estimator.sizes.${s}`)}</option>
                ))}
              </select>
            </Field>
            <Field id="mv-service" label={t("estimator.service")}>
              <select id="mv-service" className={selectClass} value={service} onChange={(e) => setService(e.target.value as MoveService)}>
                {MOVE_SERVICES.map((s) => (
                  <option key={s} value={s}>{t(`services.${s}.name`)}</option>
                ))}
              </select>
            </Field>
            <Field id="mv-distance" label={t("estimator.distance")}>
              <select id="mv-distance" className={selectClass} value={distance} onChange={(e) => setDistance(e.target.value as Distance)}>
                {DISTANCES.map((d) => (
                  <option key={d} value={d}>{t(`estimator.distances.${d}`)}</option>
                ))}
              </select>
            </Field>
            <Field id="moveDate" label={t("estimator.date")} error={err("moveDate")}>
              <Input id="moveDate" type="date" min={minDate} value={date} onChange={(e) => setDate(e.target.value)} className="h-11" {...aria("moveDate")} />
            </Field>
            <Field id="mv-floors" label={t("estimator.floors")} hint={t("estimator.floorsHint")}>
              <Input id="mv-floors" inputMode="numeric" value={floors} onChange={(e) => setFloors(e.target.value.replace(/\D/g, "").slice(0, 2))} className="h-11" />
            </Field>
            {service === "storage" && (
              <Field id="mv-storage" label={t("estimator.storageDays")}>
                <Input id="mv-storage" inputMode="numeric" value={storageDays} onChange={(e) => setStorageDays(e.target.value.replace(/\D/g, "").slice(0, 3))} className="h-11" />
              </Field>
            )}
          </div>
        </fieldset>

        <fieldset className="space-y-4 rounded-3xl border bg-card p-5">
          <legend className="sr-only">{t("request.title")}</legend>
          <div aria-hidden>
            <p className="flex items-center gap-2 font-heading text-lg font-bold">
              <Send className="size-5 text-primary" />
              {t("request.title")}
            </p>
            <p className="text-sm text-muted-foreground">{t("request.subtitle")}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="fromAddress" label={t("request.from")} error={err("fromAddress")}>
              <Input id="fromAddress" value={from} onChange={(e) => setFrom(e.target.value)} maxLength={200} className="h-11" {...aria("fromAddress")} />
            </Field>
            <Field id="toAddress" label={t("request.to")} error={err("toAddress")}>
              <Input id="toAddress" value={to} onChange={(e) => setTo(e.target.value)} placeholder={t("request.toPlaceholder")} maxLength={200} className="h-11" {...aria("toAddress")} />
            </Field>
          </div>
          <Field id="mv-language" label={t("request.language")}>
            <select id="mv-language" className={selectClass} value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>{tl(l)}</option>
              ))}
            </select>
          </Field>
          <Field id="mv-note" label={t("request.note")}>
            <Textarea id="mv-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("request.notePlaceholder")} rows={2} maxLength={500} />
          </Field>
        </fieldset>
      </div>

      <aside className="lg:sticky lg:top-20 lg:self-start">
        <div className="space-y-3 rounded-3xl border border-primary/30 bg-accent/40 p-5" aria-live="polite">
          <p className="text-sm font-medium text-muted-foreground">{t("estimator.result")}</p>
          {estimate ? (
            <>
              <p className="font-heading text-3xl font-bold">
                ₩{formatManwon(estimate.min)} – ₩{formatManwon(estimate.max)}
              </p>
              <p className="text-sm text-muted-foreground">{t(`services.${service}.name`)}</p>
              {estimate.notes.length > 0 && (
                <ul className="space-y-1.5 text-sm">
                  {estimate.notes.map((n) => (
                    <li key={n} className={cn("rounded-lg px-2.5 py-1.5", n === "peak" || n === "weekend" || n === "ladder" ? "bg-warning/10 text-warning" : "bg-muted")}>
                      {t(`estimator.notes.${n}`)}
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="text-sm text-destructive">{t("request.errors.past")}</p>
          )}
          <Button type="submit" className="h-12 w-full rounded-xl text-base" disabled={pending}>
            <Send aria-hidden />
            {t("request.submit")}
          </Button>
        </div>
      </aside>
    </form>
  );
}
