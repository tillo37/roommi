import { Bell, FlaskConical, Info, Receipt, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Term } from "@/components/common/term";
import { getRepository } from "@/lib/data";
import { isConnected } from "@/lib/backend";
import { DEPOSIT_ACTORS, availableCommands } from "@/lib/domain/deposit-machine";
import { formatManwon, formatWon } from "@/lib/domain/money";
import { nextUnpaid, paymentStatus, rentReminders, todayIso } from "@/lib/domain/rent";
import type { PaymentStatus } from "@/lib/domain/types";
import { getCurrentUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { TakeoverPanel } from "@/components/takeover/takeover-panel";
import { DepositActions } from "./deposit-actions";
import { MoveOutForm } from "./move-out-form";
import { PayButton } from "./pay-button";

const STATUS_TONE: Record<PaymentStatus, string> = {
  paid: "bg-success/10 text-success",
  due: "bg-warning/10 text-warning",
  overdue: "bg-destructive/10 text-destructive",
  scheduled: "bg-muted text-muted-foreground",
};

/** Lease page shared by tenant (/leases/[id]) and landlord (/landlord/leases/[id]). */
export async function LeaseView({ leaseId }: { leaseId: string }) {
  const repo = await getRepository();
  const user = await getCurrentUser();
  const lease = await repo.getLease(leaseId, user.id);
  if (!lease) notFound();
  const side = lease.tenantId === user.id ? "tenant" : "landlord";
  const [listing, tenant, landlord, payments, deposit, moveOut, takeover] = await Promise.all([
    repo.getListing(lease.listingId),
    repo.getProfile(lease.tenantId),
    repo.getProfile(lease.landlordId),
    repo.listPayments(lease.id),
    repo.getDeposit(lease.id),
    repo.getMoveOutReport(lease.id),
    repo.getLeaseTakeover(lease.id, user.id),
  ]);
  const t = await getTranslations();
  const format = await getFormatter();
  const today = todayIso();
  const date = (iso: string) =>
    format.dateTime(new Date(iso.length === 10 ? `${iso}T00:00:00` : iso), { year: "numeric", month: "short", day: "numeric" });
  const reminders = side === "tenant" ? rentReminders(payments, today) : [];
  const next = nextUnpaid(payments);
  const commands = deposit ? availableCommands(deposit.status).filter((c) => DEPOSIT_ACTORS[c].includes(side)) : [];
  const names = new Map([
    [lease.tenantId, tenant?.displayName],
    [lease.landlordId, landlord?.displayName],
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="space-y-1">
        <p className="text-sm text-muted-foreground">
          {t("lease.title")} · {side === "tenant" ? landlord?.displayName : tenant?.displayName}
        </p>
        <h1 className="font-heading text-2xl font-bold">
          {/* Only the owner can open the page of a home that is no longer listed. */}
          {listing && (listing.status === "published" || side === "landlord") ? (
            <Link href={`/listings/${listing.id}`} className="hover:underline">
              {listing.title}
            </Link>
          ) : (
            (listing?.title ?? lease.id)
          )}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("lease.period", { start: date(lease.startDate), end: date(lease.endDate) })} · {t("lease.rentDay", { day: lease.rentDueDay })}
        </p>
        {(lease.termType || lease.programEndDate) && (
          <p className="text-sm text-muted-foreground">
            {lease.termType && t(`leaseRequest.terms.${lease.termType}`)}
            {lease.termType && lease.programEndDate && " · "}
            {lease.programEndDate && t("lease.programEnds", { date: date(lease.programEndDate) })}
          </p>
        )}
      </header>

      <div role="note" className="flex gap-3 rounded-2xl border border-primary/30 bg-accent/50 p-4 text-sm">
        <FlaskConical className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <div>
          <p className="font-semibold">{t("lease.demoPayments")}</p>
          <p className="text-muted-foreground">{t("lease.escrowNotice")}</p>
        </div>
      </div>

      {reminders.length > 0 && (
        <ul className="space-y-2" aria-label={t("lease.nextPayment")}>
          {reminders.map((r) => (
            <li
              key={r.paymentId}
              className={cn(
                "flex items-center gap-2 rounded-2xl p-3 text-sm font-medium",
                r.kind === "overdue" ? "bg-destructive/10 text-destructive" : "bg-warning/10 text-warning",
              )}
            >
              <Bell className="size-4" aria-hidden />
              {t(`lease.reminders.${r.kind}`, { days: r.days })}
            </li>
          ))}
        </ul>
      )}

      {/* Rent */}
      <section aria-labelledby="rent" className="space-y-3 rounded-3xl border bg-card p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="rent" className="font-heading text-lg font-bold">
              {t("lease.rentSchedule")}
            </h2>
            <p className="text-sm text-muted-foreground">
              <Term k="monthlyRent">{t("common.rent")}</Term> ₩{formatManwon(lease.monthlyRent)} +{" "}
              <Term k="maintenanceFee">{t("common.maintenance")}</Term> ₩{formatManwon(lease.maintenanceFee)}
            </p>
          </div>
          {next ? (
            <div className="text-right">
              <p className="text-xs text-muted-foreground">{t("lease.nextPayment")}</p>
              <p className="font-heading text-lg font-bold">{formatWon(next.amount)}</p>
              <p className="text-xs text-muted-foreground">{date(next.dueDate)}</p>
            </div>
          ) : (
            <p className="text-sm font-semibold text-success">{t("lease.allPaid")}</p>
          )}
        </div>
        <ol className="divide-y rounded-2xl border">
          {payments.map((p) => {
            const status = paymentStatus(p, today);
            const payable = side === "tenant" && !p.paidAt && (status !== "scheduled" || p.id === next?.id);
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-3 p-3">
                <div className="min-w-36 flex-1">
                  <p className="font-medium">
                    {format.dateTime(new Date(`${p.periodMonth}-01T00:00:00`), { year: "numeric", month: "long" })}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {p.paidAt ? (
                      <span className="inline-flex items-center gap-1">
                        <Receipt className="size-3" aria-hidden />
                        {t("lease.paidOn", { date: date(p.paidAt) })} · {t("lease.receipt", { no: p.receiptNo ?? "" })}
                      </span>
                    ) : (
                      date(p.dueDate)
                    )}
                  </p>
                </div>
                <span className="text-sm font-semibold">{formatWon(p.amount)}</span>
                <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", STATUS_TONE[status])}>
                  {t(`lease.status.${status}`)}
                </span>
                {!isConnected && payable && <PayButton leaseId={lease.id} paymentId={p.id} />}
              </li>
            );
          })}
        </ol>
      </section>

      <TakeoverPanel lease={lease} payments={payments} takeover={takeover} side={side} today={today} />

      {/* Deposit */}
      {!isConnected && deposit && (
        <section aria-labelledby="deposit" className="space-y-4 rounded-3xl border bg-card p-5">
          <div className="flex flex-wrap items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
              <ShieldCheck className="size-5" aria-hidden />
            </span>
            <div className="flex-1">
              <h2 id="deposit" className="font-heading text-lg font-bold">
                {t("lease.deposit")} (<Term k="deposit" />)
              </h2>
              <p className="font-heading text-2xl font-bold">{formatWon(deposit.amount)}</p>
            </div>
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              {t(`lease.depositStatus.${deposit.status}`)}
            </span>
          </div>
          <p className="flex gap-2 text-sm text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t(`lease.depositStatusHint.${deposit.status}`)}
          </p>
          {deposit.refundAmount !== null && (
            <p className="text-sm">
              {t("lease.refundAmount")}: <strong>{formatWon(deposit.refundAmount)}</strong>
            </p>
          )}
          {deposit.events.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">{t("lease.timeline")}</h3>
              <ol className="space-y-3 border-l-2 pl-4">
                {deposit.events.map((e) => (
                  <li key={e.id} className="relative text-sm">
                    <span className="absolute top-1.5 -left-[1.4rem] size-2.5 rounded-full bg-primary" aria-hidden />
                    <p className="font-medium">
                      {t(`lease.depositStatus.${e.from}`)} → {t(`lease.depositStatus.${e.to}`)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {date(e.at)} · {names.get(e.actorId) ?? e.actorId}
                    </p>
                    {e.note && <p className="mt-1 rounded-lg bg-muted p-2">{e.note}</p>}
                    {e.evidenceUrls?.length ? (
                      <div className="mt-1 flex gap-1">
                        {e.evidenceUrls.map((u) => (
                          // eslint-disable-next-line @next/next/no-img-element -- demo evidence
                          <img key={u} src={u} alt="" className="size-12 rounded object-cover" />
                        ))}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ol>
            </div>
          )}
          <DepositActions
            leaseId={lease.id}
            commands={commands}
            suggestedRefund={deposit.refundAmount ?? Math.max(0, deposit.amount - (moveOut?.proposedDeduction ?? 0))}
          />
        </section>
      )}

      {/* Move-out */}
      {!isConnected && (
        <section aria-labelledby="moveout" className="space-y-3 rounded-3xl border bg-card p-5">
          <div>
            <h2 id="moveout" className="font-heading text-lg font-bold">
              {t("lease.moveOut")}
            </h2>
            <p className="text-sm text-muted-foreground">{t("lease.moveOutHint")}</p>
          </div>
          <MoveOutForm leaseId={lease.id} report={moveOut} side={side} />
        </section>
      )}
      <p className="text-xs text-muted-foreground">{t("common.notLegalAdvice")}</p>
    </div>
  );
}
