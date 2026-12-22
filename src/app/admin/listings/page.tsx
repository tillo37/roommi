import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AdminList, StatusPill, matchesQuery, readListParams } from "@/components/admin/admin-list";
import { ModerationButton } from "@/components/admin/moderation-button";
import { getRepository } from "@/lib/data";
import type { AdminListing } from "@/lib/domain/admin";
import { formatManwon } from "@/lib/domain/money";
import { requireAdmin } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("listings") };
}

const FILTERS = ["published", "draft", "archived", "hidden"] as const;
const state = (l: AdminListing) => (l.suspended ? "hidden" : l.status);

export default async function AdminListings({ searchParams }: PageProps) {
  const admin = await requireAdmin();
  const { filter, q } = readListParams(await searchParams, FILTERS);
  const { listings, accounts } = await (await getRepository()).getAdminSnapshot(admin.id);
  const t = await getTranslations();
  const owner = (id: string) => accounts.find((a) => a.id === id)?.displayName ?? "–";
  const label = (s: (typeof FILTERS)[number]) => (s === "hidden" ? t("admin.hidden") : t(`landlord.status.${s}`));
  const found = listings.filter((l) => matchesQuery(q, l.title, l.areaLabel, owner(l.ownerId)));
  const rows = found.filter((l) => filter === "all" || state(l) === filter);
  return (
    <AdminList
      title={t("nav.listings")}
      path="/admin/listings"
      filter={filter}
      q={q}
      empty={rows.length === 0}
      filters={[
        { id: "all", label: t("admin.all"), count: found.length },
        ...FILTERS.map((id) => ({ id, label: label(id), count: found.filter((l) => state(l) === id).length })),
      ]}
    >
      {rows.map((l) => (
        <li key={l.id} className="flex flex-wrap items-center gap-3 p-4">
          <div className="min-w-0 flex-1 basis-60">
            {/* Only published homes have a page that people other than the owner can open. */}
            {l.status === "published" ? (
              <Link href={`/listings/${l.id}`} className="font-semibold hover:underline">
                {l.title}
              </Link>
            ) : (
              <p className="font-semibold">{l.title}</p>
            )}
            <p className="text-sm text-muted-foreground">
              {owner(l.ownerId)} · {l.areaLabel}
            </p>
            <p className="text-sm text-muted-foreground">
              {t(`roomType.${l.roomType}`)} · {t("common.deposit")} ₩{formatManwon(l.deposit)} ·{" "}
              {l.monthlyRent ? `₩${formatManwon(l.monthlyRent)}${t("common.perMonth")}` : t("common.jeonse")}
            </p>
          </div>
          <StatusPill tone={l.suspended ? "bad" : l.status === "published" ? "good" : "muted"}>{label(state(l))}</StatusPill>
          {(l.suspended || l.status === "published") && <ModerationButton kind="listing" id={l.id} on={l.suspended} name={l.title} />}
        </li>
      ))}
    </AdminList>
  );
}

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}
