import { ChevronRight, Clock, HandHeart, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { RankedBars, WeeklyBars } from "@/components/admin/bar-charts";
import { getRepository } from "@/lib/data";
import { summarize } from "@/lib/domain/admin";
import { universityName } from "@/lib/domain/universities";
import { requireAdmin } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("admin");
  return { title: t("overview") };
}

const TOP = 6;

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5">
      <h2 className="font-heading text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

export default async function AdminOverview() {
  const admin = await requireAdmin();
  const repo = await getRepository();
  const [snapshot, leads, universities, t, format, locale] = await Promise.all([
    repo.getAdminSnapshot(admin.id),
    repo.listLeads(admin.id),
    repo.listUniversities(),
    getTranslations(),
    getFormatter(),
    getLocale(),
  ]);
  const s = summarize(snapshot, new Date());
  const newLeads = leads.filter((l) => l.status === "new").length;
  const accountName = (id: string) => snapshot.accounts.find((a) => a.id === id)?.displayName ?? "–";
  const listingTitle = (id: string) => snapshot.listings.find((l) => l.id === id)?.title ?? "–";
  const campus = (id: string) => {
    const u = universities.find((x) => x.id === id);
    return u ? universityName(u, locale) : id;
  };
  const regions = new Intl.DisplayNames([locale, "en"], { type: "region" });
  const country = (code: string) => (code === "ZZ" ? t("student.otherNationality") : (regions.of(code) ?? code));
  const day = (iso: string, month: "numeric" | "short") => format.dateTime(new Date(`${iso}T00:00:00+09:00`), { month, day: "numeric" });

  const stats: Array<{ label: string; value: string | number; href?: string }> = [
    { label: t("admin.stats.students"), value: s.students, href: "/admin/people?filter=tenant" },
    { label: t("admin.stats.landlords"), value: s.landlords, href: "/admin/people?filter=landlord" },
    { label: t("admin.stats.published"), value: s.publishedListings, href: "/admin/listings?filter=published" },
    { label: t("admin.stats.pending"), value: s.pendingRequests, href: "/admin/requests?filter=pending" },
    { label: t("admin.stats.viewings"), value: snapshot.pendingViewings },
    { label: t("admin.stats.leases"), value: snapshot.activeLeases },
    { label: t("admin.stats.matched"), value: t("admin.matchedOf", { matched: s.matched.students, total: s.matched.of }) },
    {
      label: t("admin.stats.decision"),
      value: s.medianDecisionDays === null ? "–" : t("admin.days", { days: Math.round(s.medianDecisionDays * 10) / 10 }),
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold">{t("admin.overview")}</h1>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="relative rounded-2xl border bg-card p-4 has-[a:hover]:bg-muted/50">
            <dt className="text-sm text-muted-foreground">
              {stat.href ? (
                <Link
                  href={stat.href}
                  className="after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
                >
                  {stat.label}
                </Link>
              ) : (
                stat.label
              )}
            </dt>
            <dd className="font-heading text-2xl font-bold">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-2">
        <Panel title={t("admin.attention")}>
          {newLeads + s.staleRequests.length + s.unverifiedLandlords.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("admin.allClear")}</p>
          ) : (
            <ul className="-mx-2 max-h-80 overflow-y-auto">
              {newLeads > 0 && (
                <li>
                  <Link href="/admin/leads?filter=new" className="flex items-center gap-3 rounded-xl p-2 hover:bg-muted/50">
                    <HandHeart className="size-5 shrink-0 text-signal" aria-hidden />
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block truncate font-medium">{t("leads.title")}</span>
                      <span className="text-muted-foreground">{t("leads.toContact", { count: newLeads })}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              )}
              {s.staleRequests.map(({ request, days }) => (
                <li key={request.id}>
                  <Link href="/admin/requests?filter=pending" className="flex items-center gap-3 rounded-xl p-2 hover:bg-muted/50">
                    <Clock className="size-5 shrink-0 text-warning" aria-hidden />
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block truncate font-medium">
                        {accountName(request.tenantId)} · {listingTitle(request.listingId)}
                      </span>
                      <span className="text-muted-foreground">{t("admin.waiting", { days })}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
              {s.unverifiedLandlords.map(({ account, listings }) => (
                <li key={account.id}>
                  <Link href="/admin/people?filter=unverified" className="flex items-center gap-3 rounded-xl p-2 hover:bg-muted/50">
                    <ShieldAlert className="size-5 shrink-0 text-warning" aria-hidden />
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block truncate font-medium">{account.displayName}</span>
                      <span className="text-muted-foreground">{t("admin.unverifiedHomes", { count: listings })}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={t("admin.weekly")}>
          <WeeklyBars
            label={t("admin.weekly")}
            weeks={s.weekly.map((w) => ({
              key: w.weekStart,
              tick: day(w.weekStart, "numeric"),
              name: t("admin.weekOf", { date: day(w.weekStart, "short") }),
              count: w.count,
            }))}
          />
        </Panel>
        <Panel title={t("admin.byUniversity")}>
          <RankedBars
            label={t("admin.byUniversity")}
            empty={t("admin.noData")}
            rows={s.universities.slice(0, TOP).map((r) => ({ ...r, name: campus(r.id) }))}
          />
        </Panel>
        <Panel title={t("admin.byNationality")}>
          <RankedBars
            label={t("admin.byNationality")}
            empty={t("admin.noData")}
            rows={s.nationalities.slice(0, TOP).map((r) => ({ ...r, name: country(r.id) }))}
          />
        </Panel>
      </div>
    </div>
  );
}
