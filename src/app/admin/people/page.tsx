import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { AdminList, StatusPill, matchesQuery, readListParams } from "@/components/admin/admin-list";
import { ModerationButton } from "@/components/admin/moderation-button";
import { VerifiedLandlordBadge, VerifiedStudentBadge } from "@/components/student/verified-badge";
import { getRepository } from "@/lib/data";
import type { AdminAccount } from "@/lib/domain/admin";
import { universityName } from "@/lib/domain/universities";
import { requireAdmin } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("admin");
  return { title: t("people") };
}

const FILTERS = ["tenant", "landlord", "unverified"] as const;
const matches = (a: AdminAccount, filter: (typeof FILTERS)[number]) =>
  filter === "unverified" ? a.role === "landlord" && !a.identityVerified : a.role === filter;

export default async function AdminPeople({ searchParams }: PageProps) {
  const admin = await requireAdmin();
  const { filter, q } = readListParams(await searchParams, FILTERS);
  const repo = await getRepository();
  const [{ accounts, listings }, universities] = await Promise.all([repo.getAdminSnapshot(admin.id), repo.listUniversities()]);
  const t = await getTranslations();
  const format = await getFormatter();
  const locale = await getLocale();
  const regions = new Intl.DisplayNames([locale, "en"], { type: "region" });
  const details = (a: AdminAccount) => {
    if (a.role === "landlord")
      return t("admin.homes", { count: listings.filter((l) => l.ownerId === a.id && l.status === "published").length });
    if (a.role === "admin") return "";
    const u = universities.find((x) => x.id === a.universityId);
    if (!u) return t("admin.noProfile");
    return [
      universityName(u, locale),
      a.degreeLevel && t(`student.degrees.${a.degreeLevel}`),
      a.nationality && (a.nationality === "ZZ" ? t("student.otherNationality") : regions.of(a.nationality)),
    ]
      .filter(Boolean)
      .join(" · ");
  };
  const label = { tenant: t("admin.stats.students"), landlord: t("admin.stats.landlords"), unverified: t("admin.unverifiedLandlords") };
  const found = accounts.filter((a) => matchesQuery(q, a.displayName, details(a)));
  const rows = found.filter((a) => filter === "all" || matches(a, filter));
  return (
    <AdminList
      title={t("admin.people")}
      hint={t("admin.verifyHint")}
      path="/admin/people"
      filter={filter}
      q={q}
      empty={rows.length === 0}
      filters={[
        { id: "all", label: t("admin.all"), count: found.length },
        ...FILTERS.map((id) => ({ id, label: label[id], count: found.filter((a) => matches(a, id)).length })),
      ]}
    >
      {rows.map((a) => (
        <li key={a.id} className="flex flex-wrap items-center gap-3 p-4">
          <div className="min-w-0 flex-1 basis-60">
            <p className="font-semibold">{a.displayName}</p>
            <p className="text-sm text-muted-foreground">{[t(`profile.${a.role}`), details(a)].filter(Boolean).join(" · ")}</p>
            <p className="text-xs text-muted-foreground">
              {t("admin.joined", { date: format.dateTime(new Date(a.createdAt), { year: "numeric", month: "short", day: "numeric" }) })}
            </p>
          </div>
          {a.role === "tenant" && a.studentVerified && <VerifiedStudentBadge status="verified" />}
          {a.role === "landlord" && (
            <>
              {a.identityVerified ? <VerifiedLandlordBadge /> : <StatusPill tone="wait">{t("admin.notVerified")}</StatusPill>}
              <ModerationButton kind="landlord" id={a.id} on={a.identityVerified} name={a.displayName} />
            </>
          )}
        </li>
      ))}
    </AdminList>
  );
}

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}
