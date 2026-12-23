import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { AdminList, matchesQuery, readListParams } from "@/components/admin/admin-list";
import { RankedBars, WeeklyBars } from "@/components/admin/bar-charts";
import { LeadStatusPill } from "@/components/admin/lead-status-pill";
import { getRepository } from "@/lib/data";
import { dateText } from "@/lib/date-text";
import { daysWaiting } from "@/lib/domain/admin";
import { LEAD_STATUSES, summarizeLeads } from "@/lib/domain/lead";
import { formatManwon } from "@/lib/domain/money";
import { universityName } from "@/lib/domain/universities";
import { requireAdmin } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("leads");
  return { title: t("title") };
}

const TOP = 6;

export default async function AdminLeads({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const admin = await requireAdmin();
  const { filter, q } = readListParams(await searchParams, LEAD_STATUSES);
  const repo = await getRepository();
  const [leads, universities, t, locale] = await Promise.all([
    repo.listLeads(admin.id),
    repo.listUniversities(),
    getTranslations(),
    getLocale(),
  ]);
  const now = new Date();
  const s = summarizeLeads(leads, now);
  const regions = new Intl.DisplayNames([locale, "en"], { type: "region" });
  const country = (code: string) => (code === "ZZ" ? t("student.otherNationality") : (regions.of(code) ?? code));
  const campus = (id: string) => {
    const u = universities.find((x) => x.id === id);
    return u ? universityName(u, locale) : id;
  };
  const day = (iso: string, month: "numeric" | "short") => dateText(locale, new Date(`${iso}T00:00:00+09:00`), { month, day: "numeric" });
  const found = leads.filter((l) => matchesQuery(q, l.name, l.contact, campus(l.universityId), country(l.nationality)));
  const rows = found.filter((l) => filter === "all" || l.status === filter);
  const stats = [
    { label: t("leads.stats.waiting"), value: s.waiting },
    { label: t("leads.stats.open"), value: s.open },
    { label: t("leads.stats.matched"), value: t("admin.matchedOf", { matched: s.matched.count, total: s.matched.of }) },
    {
      label: t("leads.stats.time"),
      value: s.medianMatchDays === null ? "–" : t("admin.days", { days: Math.round(s.medianMatchDays * 10) / 10 }),
    },
  ];
  const panel = "min-w-0 space-y-4 rounded-2xl border bg-card p-5";
  const heading = "font-heading text-lg font-bold";
  return (
    <div className="space-y-8">
      <AdminList
        title={t("leads.title")}
        hint={t("leads.hint")}
        path="/admin/leads"
        filter={filter}
        q={q}
        empty={rows.length === 0}
        filters={[
          { id: "all", label: t("admin.all"), count: found.length },
          ...LEAD_STATUSES.map((id) => ({ id, label: t(`leads.status.${id}`), count: found.filter((l) => l.status === id).length })),
        ]}
      >
        {rows.map((l) => (
          <li key={l.id} className="relative flex flex-wrap items-center gap-3 p-4 hover:bg-muted/50">
            <div className="min-w-0 flex-1 basis-60">
              <p className="font-semibold">
                <Link href={`/admin/leads/${l.id}`} className="outline-none after:absolute after:inset-0 focus-visible:underline">
                  {l.name}
                </Link>
              </p>
              <p className="text-sm text-muted-foreground">
                {campus(l.universityId)} · {country(l.nationality)}
              </p>
              <p className="text-sm text-muted-foreground">
                {day(l.moveIn, "short")} · {t("leaseRequest.months", { months: l.stayMonths })} · {formatManwon(l.budgetDeposit)} /{" "}
                {formatManwon(l.budgetMonthly)}
              </p>
            </div>
            <div className="space-y-1 sm:text-right">
              <LeadStatusPill status={l.status} />
              <p className="text-xs text-muted-foreground">
                {l.status === "new"
                  ? t("admin.waiting", { days: daysWaiting(l, now) })
                  : dateText(locale, new Date(l.createdAt), { year: "numeric", month: "short", day: "numeric" })}
              </p>
            </div>
          </li>
        ))}
      </AdminList>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border bg-card p-4">
            <dt className="text-sm text-muted-foreground">{stat.label}</dt>
            <dd className="font-heading text-2xl font-bold">{stat.value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-6 lg:grid-cols-3">
        <section className={panel}>
          <h2 className={heading}>{t("leads.weekly")}</h2>
          <WeeklyBars
            label={t("leads.weekly")}
            weeks={s.weekly.map((w) => ({
              key: w.weekStart,
              tick: day(w.weekStart, "numeric"),
              name: t("admin.weekOf", { date: day(w.weekStart, "short") }),
              count: w.count,
            }))}
          />
        </section>
        <section className={panel}>
          <h2 className={heading}>{t("leads.byUniversity")}</h2>
          <RankedBars
            label={t("leads.byUniversity")}
            empty={t("admin.noData")}
            rows={s.universities.slice(0, TOP).map((r) => ({ ...r, name: campus(r.id) }))}
          />
        </section>
        <section className={panel}>
          <h2 className={heading}>{t("leads.byNationality")}</h2>
          <RankedBars
            label={t("leads.byNationality")}
            empty={t("admin.noData")}
            rows={s.nationalities.slice(0, TOP).map((r) => ({ ...r, name: country(r.id) }))}
          />
        </section>
      </div>
    </div>
  );
}
