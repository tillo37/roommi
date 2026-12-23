import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LeaseRequestCard } from "@/components/lease/lease-request-card";
import { getRepository } from "@/lib/data";
import { formatManwon } from "@/lib/domain/money";
import { getCurrentUser } from "@/lib/session";

export default async function LeasesPage() {
  const repo = await getRepository();
  const user = await getCurrentUser();
  const t = await getTranslations("lease");
  const tr = await getTranslations("leaseRequest");
  const [leases, allRequests] = await Promise.all([repo.listLeases(user.id), repo.listLeaseRequests(user.id)]);
  const requests = allRequests.filter((r) => r.tenantId === user.id);
  const [found, offers] = await Promise.all([
    repo.getListingsByIds([...new Set([...leases.map((l) => l.listingId), ...requests.map((r) => r.listingId)])]),
    requests.some((r) => r.takeoverId) ? repo.listTakeovers(user.id) : [],
  ]);
  // A home that is being taken over may no longer be listed.
  const listings = [...found, ...offers.map((o) => o.listing)];
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {requests.length > 0 && (
        <section aria-labelledby="my-requests" className="space-y-3 pb-4">
          <h2 id="my-requests" className="font-heading text-xl font-bold">
            {tr("myRequests")}
          </h2>
          {requests.map((r) => (
            <LeaseRequestCard
              key={r.id}
              request={r}
              viewer="tenant"
              listingTitle={listings.find((x) => x.id === r.listingId)?.title ?? ""}
            />
          ))}
        </section>
      )}
      <h1 className="font-heading text-2xl font-bold">{t("myLeases")}</h1>
      {leases.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">{t("none")}</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
          {leases.map((l) => (
            <li key={l.id}>
              <Link href={`/leases/${l.id}`} className="flex items-center gap-3 p-4 hover:bg-muted/50">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{listings.find((x) => x.id === l.listingId)?.title}</p>
                  <p className="text-sm text-muted-foreground">
                    ₩{formatManwon(l.deposit)} / ₩{formatManwon(l.monthlyRent)} · {l.startDate} – {l.endDate}
                  </p>
                </div>
                <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
