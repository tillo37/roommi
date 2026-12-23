"use client";

import { FileSignature, Info } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useDateText } from "@/components/common/use-date-text";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { requestLease } from "@/app/lease-request-actions";
import { Term } from "@/components/common/term";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  MAX_TERM_MONTHS,
  MIN_TERM_MONTHS,
  checkTerm,
  leaseEndDate,
  termMonths,
  type TermIssue,
  type TermType,
} from "@/lib/domain/lease-request";
import type { Listing } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

type Limits = Pick<Listing, "minLeaseMonths" | "maxLeaseMonths" | "acceptsSemesterLease">;

const TERMS: TermType[] = ["semester", "year", "until_graduation", "custom"];

export function LeaseRequestDialog({
  listingId,
  limits,
  defaultMoveIn,
  defaultTerm,
  programEnd,
  hasStudentProfile,
  pendingRequest,
  triggerClassName,
}: {
  listingId: string;
  limits: Limits;
  defaultMoveIn: string;
  defaultTerm?: TermType;
  programEnd: string | null;
  hasStudentProfile: boolean;
  /** The student already has a pending request for this home. */
  pendingRequest: boolean;
  triggerClassName?: string;
}) {
  const t = useTranslations("leaseRequest");
  const formatDate = useDateText();
  const [open, setOpen] = useState(false);
  const [moveIn, setMoveIn] = useState(defaultMoveIn);
  const [customMonths, setCustomMonths] = useState(String(Math.max(limits.minLeaseMonths, MIN_TERM_MONTHS)));
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const options = useMemo(
    () =>
      TERMS.map((term) => {
        const months = termMonths(term, { moveIn, programEnd, customMonths: Number(customMonths) || undefined });
        return { term, months, issues: checkTerm(limits, term, months) };
      }),
    [moveIn, programEnd, customMonths, limits],
  );
  const firstOk = options.find((o) => o.issues.length === 0)?.term ?? "custom";
  const [term, setTerm] = useState<TermType>(defaultTerm ?? firstOk);
  const selected = options.find((o) => o.term === term)!;

  const fmt = (iso: string) => formatDate(new Date(`${iso}T00:00:00`), { year: "numeric", month: "short", day: "numeric" });
  const issueText = (i: TermIssue) => t(`issues.${i}`, { min: limits.minLeaseMonths, max: limits.maxLeaseMonths ?? 0 });

  if (!hasStudentProfile) {
    return (
      <Button render={<Link href="/profile/student" />} className={cn("h-12 rounded-xl text-base", triggerClassName)}>
        <FileSignature aria-hidden />
        {t("cta")}
      </Button>
    );
  }

  function submit() {
    if (selected.issues.length) return;
    startTransition(async () => {
      const res = await requestLease({
        listingId,
        termType: term,
        moveIn,
        customMonths: term === "custom" ? Number(customMonths) : undefined,
        message: message.trim() || undefined,
      });
      if (res.ok) {
        toast.success(t("sent"));
        setOpen(false);
      } else {
        toast.error(t(`errors.${res.error}` as "errors.invalid"));
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        disabled={pendingRequest}
        render={
          <Button className={cn("h-12 rounded-xl text-base", triggerClassName)}>
            <FileSignature aria-hidden />
            {pendingRequest ? t("status.pending") : t("cta")}
          </Button>
        }
      />
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="lr-move-in">{t("moveIn")}</Label>
            <Input id="lr-move-in" type="date" value={moveIn} onChange={(e) => setMoveIn(e.target.value)} className="h-11" />
          </div>

          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium">{t("term")}</legend>
            {options.map((o) => {
              const ok = o.issues.length === 0;
              const id = `lr-term-${o.term}`;
              return (
                <label
                  key={o.term}
                  htmlFor={id}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                    term === o.term ? "border-primary bg-accent" : "hover:bg-muted/60",
                    !ok && term !== o.term && "opacity-70",
                  )}
                >
                  <input
                    id={id}
                    type="radio"
                    name="term"
                    value={o.term}
                    checked={term === o.term}
                    onChange={() => setTerm(o.term)}
                    className="mt-1 accent-primary"
                  />
                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                      <span className="font-semibold">{t(`terms.${o.term}`)}</span>
                      {o.months !== null && <span className="text-sm text-muted-foreground">{t("months", { months: o.months })}</span>}
                    </span>
                    {o.months !== null && ok && moveIn && (
                      <span className="block text-xs text-muted-foreground">
                        {t("period", { start: fmt(moveIn), end: fmt(leaseEndDate(moveIn, o.months)) })}
                      </span>
                    )}
                    {o.issues.map((i) => (
                      <span key={i} className="block text-xs text-destructive">
                        {issueText(i)}
                      </span>
                    ))}
                  </span>
                </label>
              );
            })}
            {term === "custom" && (
              <div className="space-y-1.5 pl-1">
                <Label htmlFor="lr-custom">{t("customMonths")}</Label>
                <Input
                  id="lr-custom"
                  type="number"
                  inputMode="numeric"
                  min={MIN_TERM_MONTHS}
                  max={MAX_TERM_MONTHS}
                  value={customMonths}
                  onChange={(e) => setCustomMonths(e.target.value)}
                  className="h-11 w-32"
                />
              </div>
            )}
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor="lr-message">{t("message")}</Label>
            <Textarea
              id="lr-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t("messagePlaceholder")}
              maxLength={1000}
            />
          </div>

          <p role="note" className="flex gap-2 rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              {t("legalNote")} (<Term k="confirmedDate" />)
            </span>
          </p>
        </div>

        <DialogFooter>
          <Button onClick={submit} disabled={pending || selected.issues.length > 0 || !moveIn} className="h-12 w-full rounded-xl text-base">
            {t("send")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
