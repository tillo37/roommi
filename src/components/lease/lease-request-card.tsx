"use client";

import { AlertTriangle, CalendarRange, GraduationCap } from "lucide-react";
import { useTranslations } from "next-intl";
import { useDateText } from "@/components/common/use-date-text";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { decideLeaseRequest } from "@/app/lease-request-actions";
import { VerifiedStudentBadge } from "@/components/student/verified-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { DECLINE_REASONS, type DeclineReason } from "@/lib/domain/lease-request";
import type { LeaseRequest, VerificationStatus } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

export interface LeaseRequestStudent {
  name: string;
  university: string | null;
  degree: string | null;
  verification: VerificationStatus;
}

const TONE: Record<LeaseRequest["status"], string> = {
  pending: "bg-warning/10 text-warning",
  accepted: "bg-success/10 text-success",
  declined: "bg-muted text-muted-foreground",
  withdrawn: "bg-muted text-muted-foreground",
};

export function LeaseRequestCard({
  request,
  viewer,
  listingTitle,
  student,
}: {
  request: LeaseRequest;
  viewer: "landlord" | "tenant";
  listingTitle: string;
  /** Shown to the landlord. */
  student?: LeaseRequestStudent;
}) {
  const t = useTranslations("leaseRequest");
  const takeover = useTranslations("takeover");
  const formatDate = useDateText();
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState<DeclineReason>("dates_dont_work");
  const fmt = (iso: string) => formatDate(new Date(`${iso}T00:00:00`), { year: "numeric", month: "short", day: "numeric" });

  const prog = request.programEndDate;
  const endsAfter = prog !== null && request.endDate > prog;
  const endsBefore = prog !== null && request.endDate < prog && request.termType !== "semester";

  function act(action: "accept" | "decline" | "withdraw") {
    startTransition(async () => {
      const res = await decideLeaseRequest({ id: request.id, action, reason: action === "decline" ? reason : undefined });
      if (res.ok) toast.success(t(action === "accept" ? "acceptedToast" : action === "decline" ? "declinedToast" : "withdrawnToast"));
      else toast.error(t(`errors.${res.error}` as "errors.invalid"));
    });
  }

  return (
    <article className="space-y-3 rounded-2xl border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          {viewer === "landlord" && student ? (
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              {student.name}
              <VerifiedStudentBadge status={student.verification} />
            </p>
          ) : null}
          <p className={cn("truncate", viewer === "landlord" ? "text-sm text-muted-foreground" : "font-semibold")}>{listingTitle}</p>
          {viewer === "landlord" && student?.university && (
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <GraduationCap className="size-4" aria-hidden />
              {[student.university, student.degree].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
        <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold", TONE[request.status])}>
          {t(`status.${request.status}`)}
        </span>
      </div>

      {request.takeoverId && (
        <div className="rounded-xl border border-signal/30 bg-signal/5 p-3 text-sm">
          <p className="font-semibold">{takeover("tag")}</p>
          {viewer === "landlord" && request.status === "pending" && (
            <p className="mt-0.5 text-pretty text-muted-foreground">{takeover("landlordHint", { date: fmt(request.moveIn) })}</p>
          )}
        </div>
      )}

      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-xl bg-muted/60 p-2.5">
          <dt className="text-xs text-muted-foreground">{t("term")}</dt>
          <dd className="font-semibold">
            {t(`terms.${request.termType}`)} · {t("months", { months: request.months })}
          </dd>
        </div>
        <div className="rounded-xl bg-muted/60 p-2.5">
          <dt className="flex items-center gap-1 text-xs text-muted-foreground">
            <CalendarRange className="size-3.5" aria-hidden />
            {t("dates")}
          </dt>
          <dd className="font-semibold">{t("period", { start: fmt(request.moveIn), end: fmt(request.endDate) })}</dd>
        </div>
        {prog && (
          <div className="col-span-2 rounded-xl bg-muted/60 p-2.5">
            <dt className="text-xs text-muted-foreground">{t("programEnds")}</dt>
            <dd className="font-semibold">{fmt(prog)}</dd>
          </div>
        )}
      </dl>

      {(endsAfter || endsBefore) && (
        <p className="flex gap-2 rounded-xl border border-warning/40 bg-warning/10 p-2.5 text-xs">
          <AlertTriangle className="size-4 shrink-0 text-warning" aria-hidden />
          {endsAfter ? t("endsAfterProgram") : t("endsBeforeProgram")}
        </p>
      )}

      {request.message && <p className="rounded-xl bg-muted p-3 text-sm">“{request.message}”</p>}
      {request.status === "declined" && request.declineReason && (
        <p className="text-sm text-muted-foreground">{t(`declineReasons.${request.declineReason}`)}</p>
      )}

      {request.status === "accepted" && request.leaseId && (
        // Load a fresh, authenticated copy of the contract after an approval.
        <a
          href={viewer === "landlord" ? `/landlord/leases/${request.leaseId}` : `/leases/${request.leaseId}`}
          className={cn(buttonVariants({ variant: "outline" }), "h-11 w-full rounded-xl")}
        >
          {t("openLease")}
        </a>
      )}

      {request.status === "pending" && viewer === "landlord" && (
        <div className="space-y-2">
          <Button disabled={pending} onClick={() => act("accept")} className="h-11 w-full rounded-xl">
            {t("accept")}
          </Button>
          <div className="flex gap-2">
            <label className="sr-only" htmlFor={`reason-${request.id}`}>
              {t("declineReason")}
            </label>
            <select
              id={`reason-${request.id}`}
              value={reason}
              onChange={(e) => setReason(e.target.value as DeclineReason)}
              className="h-11 min-w-0 flex-1 rounded-xl border bg-background px-3 text-sm"
            >
              {DECLINE_REASONS.map((r) => (
                <option key={r} value={r}>
                  {t(`declineReasons.${r}`)}
                </option>
              ))}
            </select>
            <Button variant="outline" disabled={pending} onClick={() => act("decline")} className="h-11 rounded-xl">
              {t("decline")}
            </Button>
          </div>
        </div>
      )}
      {request.status === "pending" && viewer === "tenant" && (
        <Button variant="outline" disabled={pending} onClick={() => act("withdraw")} className="h-11 w-full rounded-xl">
          {t("withdraw")}
        </Button>
      )}
    </article>
  );
}
