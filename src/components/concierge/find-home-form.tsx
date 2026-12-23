"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { submitLead, type LeadFormInput } from "@/app/lead-actions";
import { Field, selectClass, useNationalityName } from "@/components/student/student-fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CONTACT_METHODS, LEAD_STAYS } from "@/lib/domain/lead";
import { NATIONALITY_CODES } from "@/lib/domain/student";
import { useContactMethodName, useStayName } from "./names";

interface Props {
  demo: boolean;
  today: string;
  universities: Array<{ id: string; name: string; city: string }>;
  defaults: { universityId: string; moveIn: string; stayMonths: number; deposit: string; monthly: string };
}

export function FindHomeForm({ demo, today, universities, defaults }: Props) {
  const t = useTranslations();
  const nationality = useNationalityName();
  const stayName = useStayName();
  const methodName = useContactMethodName();
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const [invalid, setInvalid] = useState<string[]>([]);
  const [failed, setFailed] = useState<"limit" | "error" | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();
  const cities = [...new Set(universities.map((u) => u.city))];

  useEffect(() => {
    if (sent) done.current?.focus();
  }, [sent]);
  useEffect(() => {
    if (invalid.length) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [invalid]);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "");
    const manwon = (key: string) => (text(key).trim() ? Number(text(key).replace(/[,\s]/g, "")) * 10_000 : NaN);
    const input = {
      name: text("name"),
      contactMethod: text("contactMethod"),
      contact: text("contact"),
      universityId: text("universityId"),
      nationality: text("nationality"),
      moveIn: text("moveIn"),
      stayMonths: Number(text("stayMonths")),
      budgetDeposit: manwon("budgetDeposit"),
      budgetMonthly: manwon("budgetMonthly"),
      note: text("note"),
    } as LeadFormInput;
    startTransition(async () => {
      setFailed(null);
      try {
        const result = await submitLead(input, data.get("consent") === "on", text("website"));
        if (result.ok) return setSent(true);
        setInvalid(result.fields);
        if (!result.fields.length) setFailed(result.error === "rate_limited" ? "limit" : "error");
      } catch {
        setFailed("error");
      }
    });
  }

  if (sent)
    return (
      <section className="rise space-y-4 rounded-3xl border bg-card p-6 md:p-8">
        <CheckCircle2 className="size-10 text-success" aria-hidden />
        <h2 ref={done} tabIndex={-1} className="font-heading text-xl font-bold outline-none">
          {t("concierge.sentTitle")}
        </h2>
        <p className="text-pretty text-muted-foreground">{t(demo ? "concierge.sentDemo" : "concierge.sentText")}</p>
        <div className="flex flex-wrap gap-2">
          <Link href="/" className={buttonVariants({ className: "h-11 px-5" })}>
            {t("shell.links.explore")}
          </Link>
          {demo && (
            <Link href="/admin/leads" className={buttonVariants({ variant: "outline", className: "h-11 px-5" })}>
              {t("concierge.seeAdmin")}
            </Link>
          )}
        </div>
      </section>
    );

  const error = (key: string) => (invalid.includes(key) ? t("student.errors.invalid") : undefined);
  const aria = (key: string) => (invalid.includes(key) ? { "aria-invalid": true as const, "aria-describedby": `${key}-error` } : {});
  return (
    <form ref={form} onSubmit={submit} noValidate className="space-y-5 rounded-3xl border bg-card p-5 md:p-8">
      {demo && <p className="rounded-xl bg-warning/10 p-3 text-sm">{t("concierge.demoNote")}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="universityId" label={t("student.university")} error={error("universityId")}>
          <select
            id="universityId"
            name="universityId"
            className={selectClass}
            defaultValue={defaults.universityId}
            {...aria("universityId")}
          >
            {cities.map((city) => (
              <optgroup key={city} label={city}>
                {universities
                  .filter((u) => u.city === city)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </Field>
        <Field id="nationality" label={t("student.nationality")} error={error("nationality")}>
          <select id="nationality" name="nationality" className={selectClass} defaultValue="" {...aria("nationality")}>
            <option value="" disabled>
              –
            </option>
            {NATIONALITY_CODES.map((code) => (
              <option key={code} value={code}>
                {nationality(code)}
              </option>
            ))}
          </select>
        </Field>
        <Field id="moveIn" label={t("leaseRequest.moveIn")} error={error("moveIn")}>
          <Input id="moveIn" name="moveIn" type="date" min={today} defaultValue={defaults.moveIn} className="h-11" {...aria("moveIn")} />
        </Field>
        <Field id="stayMonths" label={t("concierge.stay")} error={error("stayMonths")}>
          <select id="stayMonths" name="stayMonths" className={selectClass} defaultValue={defaults.stayMonths} {...aria("stayMonths")}>
            {LEAD_STAYS.map((months) => (
              <option key={months} value={months}>
                {stayName(months)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <fieldset className="grid grid-cols-2 items-end gap-4">
        <legend className="mb-1.5 text-sm font-medium">{t("student.budget")}</legend>
        {(["budgetDeposit", "budgetMonthly"] as const).map((key) => (
          <Field key={key} id={key} label={t(`student.${key}`)} error={error(key)}>
            <Input
              id={key}
              name={key}
              inputMode="numeric"
              defaultValue={key === "budgetDeposit" ? defaults.deposit : defaults.monthly}
              className="h-11"
              {...aria(key)}
            />
          </Field>
        ))}
      </fieldset>
      <Field id="name" label={t("concierge.name")} error={error("name")}>
        <Input id="name" name="name" autoComplete="name" maxLength={60} className="h-11" {...aria("name")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="contactMethod" label={t("concierge.contactMethod")}>
          <select id="contactMethod" name="contactMethod" className={selectClass} defaultValue="email">
            {CONTACT_METHODS.map((m) => (
              <option key={m} value={m}>
                {methodName(m)}
              </option>
            ))}
          </select>
        </Field>
        <Field id="contact" label={t("concierge.contact")} error={error("contact")}>
          <Input id="contact" name="contact" maxLength={120} autoCapitalize="none" className="h-11" {...aria("contact")} />
        </Field>
      </div>
      <Field id="note" label={t("concierge.note")} error={error("note")}>
        <Textarea id="note" name="note" rows={3} maxLength={1000} {...aria("note")} />
      </Field>
      <div aria-hidden className="absolute -left-[9999px]">
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="space-y-1.5">
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="consent" className="mt-0.5 size-5 shrink-0 accent-primary" {...aria("consent")} />
          <span className="text-pretty">{t("concierge.consent")}</span>
        </label>
        {error("consent") && (
          <p id="consent-error" className="text-sm text-destructive">
            {error("consent")}
          </p>
        )}
      </div>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          {failed === "limit" ? t("concierge.limit") : `${t("common.error")} ${t("common.retry")}`}
        </p>
      )}
      <Button type="submit" disabled={pending} className="h-12 w-full text-base">
        {t("concierge.submit")}
      </Button>
    </form>
  );
}
