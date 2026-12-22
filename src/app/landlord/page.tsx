import { ChevronRight, Plus } from "lucide-react";
import { sizedPhoto } from "@/lib/photo-url";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ListingStatusToggle } from "@/components/landlord/listing-status-toggle";
import { ViewingRequestCard } from "@/components/landlord/viewing-request-card";
import { buttonVariants } from "@/components/ui/button";
import { getRepository } from "@/lib/data";
import { formatManwon } from "@/lib/domain/money";
import { paymentStatus, todayIso } from "@/lib/domain/rent";
import { getCurrentUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("landlord");
  return { title: t("dashboard") };
}

export default async function LandlordDashboard() {
  const repo = await getRepository();
  const user = await getCurrentUser();
  const t = await getTranslations();
  const today = todayIso();
  const [listings, requests, leases, profiles] = await Promise.all([
    repo.listListings({ ownerId: user.id, statuses: ["published", "draft", "archived"] }),
    repo.listViewingRequests(user.id),
    repo.listLeases(user.id),
    repo.listProfiles(),
  ]);
  const name = (id: string) => profiles.find((p) => p.id === id)?.displayName ?? id;
  const title = (id: string) => listings.find((l) => l.id === id)?.title ?? id;
  const pending = requests.filter((r) => r.status === "pending" && r.landlordId === user.id);

  const leaseRows = await Promise.all(
    leases
      .filter((l) => l.landlordId === user.id)
      .map(async (lease) => {
        const [payments, deposit] = await Promise.all([repo.listPayments(lease.id), repo.getDeposit(lease.id)]);
        const thisMonth = payments.find((p) => p.periodMonth === today.slice(0, 7));
        const unpaid = payments.filter((p) => ["due", "overdue"].includes(paymentStatus(p, today)));
        return { lease, thisMonth, unpaid, deposit };
      }),
  );
  const unpaidCount = leaseRows.reduce((n, r) => n + r.unpaid.length, 0);

  const stats = [
    { key: "listings", value: listings.filter((l) => l.status === "published").length },
    { key: "requests", value: pending.length },
    { key: "tenants", value: leaseRows.length },
    { key: "unpaid", value: unpaidCount },
  ] as const;

  return (
    <div className="space-y-8">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">{t("landlord.dashboard")}</p>
          <h1 className="font-heading text-2xl font-bold">{t("landlord.greeting", { name: user.displayName })}</h1>
        </div>
        <Link href="/landlord/listings/new" className={buttonVariants({ className: "h-11 rounded-xl px-4" })}>
          <Plus aria-hidden />
          {t("nav.newListing")}
        </Link>
      </header>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.key} className="rounded-2xl border bg-card p-4">
            <dt className="text-sm text-muted-foreground">{t(`landlord.stats.${s.key}`)}</dt>
            <dd className={cn("font-heading text-3xl font-bold", s.key === "unpaid" && s.value > 0 && "text-destructive")}>{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-8 [&>*]:min-w-0 lg:grid-cols-2">
        <section aria-labelledby="req" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="req" className="font-heading text-lg font-bold">
              {t("landlord.viewingRequests")}
            </h2>
            <Link href="/landlord/requests" className="text-sm text-primary hover:underline">
              {t("nav.requests")} →
            </Link>
          </div>
          {pending.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("landlord.noRequests")}</p>
          ) : (
            pending
              .slice(0, 3)
              .map((r) => (
                <ViewingRequestCard key={r.id} request={r} tenantName={name(r.tenantId)} listingTitle={title(r.listingId)} canRespond />
              ))
          )}
        </section>

        <section aria-labelledby="ten" className="space-y-3">
          <h2 id="ten" className="font-heading text-lg font-bold">
            {t("landlord.tenants")}
          </h2>
          <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
            {leaseRows.map(({ lease, thisMonth, unpaid, deposit }) => {
              const status = thisMonth ? paymentStatus(thisMonth, today) : null;
              return (
                <li key={lease.id}>
                  <Link href={`/landlord/leases/${lease.id}`} className="flex items-center gap-3 p-4 hover:bg-muted/50">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{name(lease.tenantId)}</p>
                      <p className="truncate text-sm text-muted-foreground">{title(lease.listingId)}</p>
                      <p className="mt-1 flex flex-wrap gap-1.5 text-xs">
                        {status && (
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 font-medium",
                              status === "paid"
                                ? "bg-success/10 text-success"
                                : status === "overdue"
                                  ? "bg-destructive/10 text-destructive"
                                  : "bg-warning/10 text-warning",
                            )}
                          >
                            {t("landlord.rentThisMonth")}: {t(`lease.status.${status}`)}
                          </span>
                        )}
                        {deposit && (
                          <span className="rounded-full bg-muted px-2 py-0.5 font-medium">
                            {t("lease.deposit")}: {t(`lease.depositStatus.${deposit.status}`)}
                          </span>
                        )}
                        {unpaid.length > 1 && (
                          <span className="rounded-full bg-destructive/10 px-2 py-0.5 font-medium text-destructive">+{unpaid.length}</span>
                        )}
                      </p>
                    </div>
                    <span className="text-sm font-semibold">₩{formatManwon(lease.monthlyRent + lease.maintenanceFee)}</span>
                    <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section aria-labelledby="lst" className="space-y-3">
        <h2 id="lst" className="font-heading text-lg font-bold">
          {t("landlord.myListings")}
        </h2>
        {listings.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("landlord.noListings")}</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {listings.map((l) => (
              <li key={l.id} className="flex items-center gap-3 rounded-2xl border bg-card p-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- generated SVG placeholders */}
                <img src={sizedPhoto(l.photos[0]?.url ?? "", 160)} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <Link href={`/listings/${l.id}`} className="line-clamp-1 font-semibold hover:underline">
                    {l.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {t(`roomType.${l.roomType}`)} ·{" "}
                    {l.monthlyRent ? `₩${formatManwon(l.deposit)} / ₩${formatManwon(l.monthlyRent)}` : `전세 ₩${formatManwon(l.deposit)}`}
                  </p>
                  <span className={cn("text-xs font-semibold", l.status === "published" ? "text-success" : "text-muted-foreground")}>
                    {l.suspended ? t("admin.hidden") : t(`landlord.status.${l.status}`)}
                  </span>
                </div>
                {!l.suspended && <ListingStatusToggle listingId={l.id} status={l.status} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
