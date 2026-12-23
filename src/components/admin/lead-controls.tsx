"use client";

import { Check, Copy, ExternalLink, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteLead, updateLead } from "@/app/admin/leads/actions";
import { selectClass } from "@/components/student/student-fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  ADMIN_NOTES_MAX,
  canMoveLead,
  LEAD_STEPS,
  LOST_REASONS,
  nextLeadStep,
  type LeadPatch,
  type LeadStatus,
  type LostReason,
} from "@/lib/domain/lead";
import { cn } from "@/lib/utils";

function useLeadUpdate(id: string) {
  const t = useTranslations("common");
  const [pending, startTransition] = useTransition();
  const save = (patch: LeadPatch, done?: string) =>
    startTransition(async () => {
      const { ok } = await updateLead(id, patch);
      if (!ok) toast.error(t("error"));
      else if (done) toast.success(done);
    });
  return { pending, save };
}

/** The steps on one line, like a commute: the lit part shows how far this lead has come. */
export function LeadProgress({ id, status, lostReason }: { id: string; status: LeadStatus; lostReason: LostReason | null }) {
  const t = useTranslations("leads");
  const { pending, save } = useLeadUpdate(id);
  const [closing, setClosing] = useState(false);
  const [reason, setReason] = useState<LostReason>("found_elsewhere");
  const at = status === "lost" ? -1 : LEAD_STEPS.indexOf(status);
  const next = nextLeadStep(status);
  return (
    <section aria-label={t("progress")} className="space-y-5 rounded-2xl border bg-card p-5">
      {status === "lost" ? (
        <p className="font-semibold text-destructive">
          {t("status.lost")}
          {lostReason && ` · ${t(`lost.${lostReason}`)}`}
        </p>
      ) : (
        <ol className="grid grid-cols-5">
          {LEAD_STEPS.map((step, i) => (
            <li
              key={step}
              aria-current={i === at ? "step" : undefined}
              className="relative flex min-w-0 flex-col items-center gap-2 text-center"
            >
              {i > 0 && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-3 right-[calc(50%+1rem)] left-[calc(-50%+1rem)] h-0.5 -translate-y-1/2 rounded-full",
                    i <= at ? "bg-gradient-to-r from-primary to-signal" : "bg-border",
                  )}
                />
              )}
              <span
                aria-hidden
                className={cn(
                  "grid size-6 place-items-center rounded-full border-2",
                  i < at && "border-signal bg-signal text-background",
                  i === at && "border-primary bg-primary shadow-[0_0_18px_0_var(--glow)]",
                )}
              >
                {i < at && <Check className="size-3.5" strokeWidth={3} />}
              </span>
              <span className={cn("sr-only text-sm leading-tight sm:not-sr-only", i === at ? "font-semibold" : "text-muted-foreground")}>
                {t(`status.${step}`)}
              </span>
            </li>
          ))}
        </ol>
      )}
      {/* Five step names don't fit on a phone, so it shows the current one. */}
      {status !== "lost" && (
        <p aria-hidden className="text-center font-semibold sm:hidden">
          {t(`status.${status}`)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {next && (
          <Button className="h-11 px-5" disabled={pending} onClick={() => save({ from: status, to: next })}>
            {t("moveTo", { status: t(`status.${next}`) })}
          </Button>
        )}
        {status === "lost" && (
          <Button variant="outline" className="h-11 px-5" disabled={pending} onClick={() => save({ from: status, to: "contacted" })}>
            {t("reopen")}
          </Button>
        )}
        {canMoveLead(status, "lost") && !closing && (
          <Button variant="outline" className="h-11 px-5" onClick={() => setClosing(true)}>
            {t("lose")}
          </Button>
        )}
      </div>
      {closing && (
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-48 flex-1 space-y-1.5 text-sm font-medium">
            <span>{t("reason")}</span>
            <select className={selectClass} value={reason} onChange={(e) => setReason(e.target.value as LostReason)}>
              {LOST_REASONS.map((r) => (
                <option key={r} value={r}>
                  {t(`lost.${r}`)}
                </option>
              ))}
            </select>
          </label>
          <Button
            variant="destructive"
            className="h-11 px-5"
            disabled={pending}
            onClick={() => save({ from: status, to: "lost", lostReason: reason })}
          >
            {t("lose")}
          </Button>
          <Cancel onClick={() => setClosing(false)} />
        </div>
      )}
    </section>
  );
}

function Cancel({ onClick }: { onClick: () => void }) {
  const t = useTranslations("common");
  return (
    <Button variant="ghost" className="h-11 px-4" onClick={onClick}>
      {t("cancel")}
    </Button>
  );
}

export function LeadNotes({ id, notes }: { id: string; notes: string }) {
  const t = useTranslations();
  const { pending, save } = useLeadUpdate(id);
  const [text, setText] = useState(notes);
  return (
    <div className="space-y-2">
      <Textarea aria-label={t("leads.notes")} rows={4} maxLength={ADMIN_NOTES_MAX} value={text} onChange={(e) => setText(e.target.value)} />
      <Button
        variant="outline"
        className="h-10 px-4"
        disabled={pending || text.trim() === notes}
        onClick={() => save({ adminNotes: text }, t("common.saved"))}
      >
        {t("common.save")}
      </Button>
    </div>
  );
}

export function HomePick({
  leadId,
  listingIds,
  listingId,
  title,
  full,
}: {
  leadId: string;
  listingIds: string[];
  listingId: string;
  title: string;
  full: boolean;
}) {
  const t = useTranslations("leads");
  const { pending, save } = useLeadUpdate(leadId);
  const picked = listingIds.includes(listingId);
  const label = picked ? t("remove") : t("add");
  return (
    <Button
      variant={picked ? "ghost" : "outline"}
      className="ml-auto h-10 px-3"
      disabled={pending || full}
      aria-label={`${label}: ${title}`}
      onClick={() => save({ listingIds: picked ? listingIds.filter((x) => x !== listingId) : [...listingIds, listingId] })}
    >
      {picked ? <X aria-hidden /> : <Plus aria-hidden />}
      {label}
    </Button>
  );
}

export function ShortlistLink({ token }: { token: string }) {
  const t = useTranslations();
  const path = `/shortlist/${token}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.origin + path);
      toast.success(t("leads.copied"));
    } catch {
      toast.error(t("common.error"));
    }
  }
  return (
    <div className="flex flex-wrap gap-2 border-t pt-4">
      <Button className="h-11 px-5" onClick={copy}>
        <Copy aria-hidden />
        {t("leads.copyLink")}
      </Button>
      <a href={path} target="_blank" rel="noopener" className={buttonVariants({ variant: "outline", className: "h-11 px-5" })}>
        <ExternalLink aria-hidden />
        {t("leads.openLink")}
      </a>
    </div>
  );
}

export function DeleteLead({ id, name }: { id: string; name: string }) {
  const t = useTranslations();
  const [asking, setAsking] = useState(false);
  const [pending, startTransition] = useTransition();
  if (!asking)
    return (
      <Button variant="ghost" className="h-10 px-3 text-destructive" onClick={() => setAsking(true)}>
        {t("leads.delete")}
      </Button>
    );
  return (
    <div role="alertdialog" aria-label={t("leads.delete")} className="space-y-3 rounded-2xl border border-destructive/40 p-4">
      <p className="text-sm">{t("leads.deleteConfirm", { name })}</p>
      <div className="flex gap-2">
        <Button
          variant="destructive"
          className="h-11 px-5"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              // On success the action leaves this page.
              const result = await deleteLead(id);
              if (result && !result.ok) toast.error(t("common.error"));
            })
          }
        >
          {t("leads.delete")}
        </Button>
        <Cancel onClick={() => setAsking(false)} />
      </div>
    </div>
  );
}
