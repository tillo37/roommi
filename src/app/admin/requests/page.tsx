import { getFormatter, getTranslations } from "next-intl/server";
import { AdminList, StatusPill, matchesQuery, readListParams } from "@/components/admin/admin-list";
import { getRepository } from "@/lib/data";
import { daysWaiting } from "@/lib/domain/admin";
import { LEASE_REQUEST_STATUSES } from "@/lib/domain/lease-request";
import { requireAdmin } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("leaseRequest");
  return { title: t("incomingTitle") };
}

const TONE = { pending: "wait", accepted: "good", declined: "muted", withdrawn: "muted" } as const;

/** Read-only: accepting or declining stays with the landlord. */
export default async function AdminRequests({ searchParams }: PageProps) {
  const admin = await requireAdmin();
  const { filter, q } = readListParams(await searchParams, LEASE_REQUEST_STATUSES);
  const { requests, accounts, listings } = await (await getRepository()).getAdminSnapshot(admin.id);
  const t = await getTranslations();
  const format = await getFormatter();
  const now = new Date();
  const person = (id: string) => accounts.find((a) => a.id === id)?.displayName ?? "–";
  const home = (id: string) => listings.find((l) => l.id === id)?.title ?? "–";
  const date = (iso: string) => format.dateTime(new Date(iso), { year: "numeric", month: "short", day: "numeric" });
  const found = requests.filter((r) => matchesQuery(q, person(r.tenantId), person(r.landlordId), home(r.listingId)));
  const rows = found.filter((r) => filter === "all" || r.status === filter);
  return (
    <AdminList
      title={t("leaseRequest.incomingTitle")}
      path="/admin/requests"
      filter={filter}
      q={q}
      empty={rows.length === 0}
      filters={[
        { id: "all", label: t("admin.all"), count: found.length },
        ...LEASE_REQUEST_STATUSES.map((id) => ({
          id,
          label: t(`leaseRequest.status.${id}`),
          count: found.filter((r) => r.status === id).length,
        })),
      ]}
    >
      {rows.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-3 p-4">
          <div className="min-w-0 flex-1 basis-60">
            <p className="font-semibold">
              {person(r.tenantId)} → {person(r.landlordId)}
            </p>
            <p className="truncate text-sm text-muted-foreground">{home(r.listingId)}</p>
            <p className="text-sm text-muted-foreground">
              {t(`leaseRequest.terms.${r.termType}`)} · {t("leaseRequest.months", { months: r.months })} · {t("leaseRequest.moveIn")}{" "}
              {date(`${r.moveIn}T00:00:00+09:00`)}
            </p>
          </div>
          <div className="space-y-1 sm:text-right">
            <StatusPill tone={TONE[r.status]}>{t(`leaseRequest.status.${r.status}`)}</StatusPill>
            <p className="text-xs text-muted-foreground">
              {r.status === "pending" ? t("admin.waiting", { days: daysWaiting(r, now) }) : date(r.decidedAt ?? r.createdAt)}
            </p>
          </div>
        </li>
      ))}
    </AdminList>
  );
}

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}
