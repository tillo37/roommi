import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getRepository } from "@/lib/data";
import { formatManwon } from "@/lib/domain/money";
import { getCurrentUser } from "@/lib/session";

export default async function LeasesPage() {
  const repo = getRepository();
  const user = await getCurrentUser();
  const t = await getTranslations("lease");
  const leases = await repo.listLeases(user.id);
  const listings = await repo.getListingsByIds(leases.map((l) => l.listingId));
  return (
    <div className="mx-auto max-w-2xl space-y-4">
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
