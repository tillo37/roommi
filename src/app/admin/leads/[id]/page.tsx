import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { DeleteLead, HomePick, LeadNotes, LeadProgress, ShortlistLink } from "@/components/admin/lead-controls";
import { matchesQuery, readListParams, StatusPill } from "@/components/admin/admin-list";
import { useContactMethodName, useStayName } from "@/components/concierge/names";
import { CommuteLine } from "@/components/listings/commute-line";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getRepository } from "@/lib/data";
import { dateText } from "@/lib/date-text";
import { homeIssues, SHORTLIST_MAX, suggestHomes, type HomeSuggestion, type Lead } from "@/lib/domain/lead";
import { mockTransitEstimate } from "@/lib/domain/geo";
import { formatManwon, formatWon } from "@/lib/domain/money";
import { universityName } from "@/lib/domain/universities";
import { sizedPhoto } from "@/lib/photo-url";
import { requireAdmin } from "@/lib/session";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

export async function generateMetadata() {
  const t = await getTranslations("leads");
  return { title: t("title"), referrer: "no-referrer" };
}

const SHOWN = 8;

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function Panel({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="min-w-0 space-y-4 rounded-2xl border bg-card p-5">
      <div>
        <h2 className="font-heading text-lg font-bold">{title}</h2>
        {hint && <p className="mt-1 text-sm text-pretty text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Details({ lead, campus, country, moveIn, sent }: { lead: Lead; campus: string; country: string; moveIn: string; sent: string }) {
  const t = useTranslations();
  const stay = useStayName();
  const method = useContactMethodName();
  const rows = [
    [method(lead.contactMethod), lead.contact],
    [t("common.language"), t(`languages.${lead.language}`)],
    [t("student.university"), campus],
    [t("student.nationality"), country],
    [t("leaseRequest.moveIn"), moveIn],
    [t("concierge.stay"), stay(lead.stayMonths)],
    [t("student.budgetDeposit"), formatManwon(lead.budgetDeposit)],
    [t("student.budgetMonthly"), formatManwon(lead.budgetMonthly)],
    [t("leads.sent"), sent],
  ];
  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 font-medium break-words">{value}</dd>
          </div>
        ))}
      </dl>
      {lead.note && <blockquote className="rounded-xl bg-muted/60 p-3 text-sm whitespace-pre-wrap">{lead.note}</blockquote>}
    </>
  );
}

function HomeRow({ lead, home, campus }: { lead: Lead; home: HomeSuggestion; campus: string }) {
  const t = useTranslations();
  const { listing, commute, issues } = home;
  const cover = listing.photos[0];
  const picked = lead.listingIds.includes(listing.id);
  return (
    <li className="flex gap-3 py-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- remote photo sized by the photo host */}
      {cover && <img src={sizedPhoto(cover.url, 240)} alt="" loading="lazy" className="size-20 shrink-0 rounded-xl object-cover" />}
      <div className="min-w-0 flex-1 space-y-1.5">
        <Link href={`/listings/${listing.id}`} className="line-clamp-2 text-sm font-semibold hover:underline">
          {listing.title}
        </Link>
        <p className="text-xs text-muted-foreground tabular-nums">
          {t("common.deposit")} {formatWon(listing.deposit)} · {t("common.rent")} {formatWon(listing.monthlyRent)}
        </p>
        <CommuteLine
          minutes={commute.minutes}
          mode={commute.mode}
          label={t(commute.mode === "walk" ? "listing.commuteWalk" : "listing.commuteTransit", { minutes: commute.minutes, campus })}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ul className="flex flex-wrap gap-1">
            {listing.status !== "published" && (
              <li>
                <StatusPill tone="bad">{t("leads.unavailable")}</StatusPill>
              </li>
            )}
            {issues.map((i) => (
              <li key={i}>
                <StatusPill tone="wait">{t(`leads.issues.${i}`)}</StatusPill>
              </li>
            ))}
          </ul>
          <HomePick
            leadId={lead.id}
            listingIds={lead.listingIds}
            listingId={listing.id}
            title={listing.title}
            full={!picked && lead.listingIds.length >= SHORTLIST_MAX}
          />
        </div>
      </div>
    </li>
  );
}

export default async function AdminLead({ params, searchParams }: PageProps) {
  const admin = await requireAdmin();
  const { id } = await params;
  const { q } = readListParams(await searchParams, []);
  const repo = await getRepository();
  const [leads, universities, t, locale] = await Promise.all([
    repo.listLeads(admin.id),
    repo.listUniversities(),
    getTranslations(),
    getLocale(),
  ]);
  const lead = leads.find((l) => l.id === id);
  if (!lead) notFound();
  const university = universities.find((u) => u.id === lead.universityId);
  if (!university) notFound();
  const [picked, published] = await Promise.all([repo.getListingsByIds(lead.listingIds), repo.listListings()]);
  const campus = universityName(university, locale);
  const suggestions = suggestHomes(lead, published, university)
    .filter((h) => !lead.listingIds.includes(h.listing.id) && matchesQuery(q, h.listing.title, h.listing.areaLabel, h.listing.addressKo))
    .slice(0, SHOWN);
  const day = { year: "numeric", month: "short", day: "numeric" } as const;
  const country =
    lead.nationality === "ZZ"
      ? t("student.otherNationality")
      : (new Intl.DisplayNames([locale, "en"], { type: "region" }).of(lead.nationality) ?? lead.nationality);
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <Link href="/admin/leads" className="-ml-1 inline-flex h-10 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" aria-hidden />
          {t("leads.title")}
        </Link>
        <h1 className="font-heading text-2xl font-bold break-words">{lead.name}</h1>
      </header>
      <LeadProgress key={lead.status} id={lead.id} status={lead.status} lostReason={lead.lostReason} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-6">
          <Panel title={t("leads.needs")}>
            <Details
              lead={lead}
              campus={campus}
              country={country}
              moveIn={dateText(locale, new Date(`${lead.moveIn}T00:00:00+09:00`), day)}
              sent={dateText(locale, new Date(lead.createdAt), day)}
            />
          </Panel>
          <Panel title={t("leads.notes")} hint={t("leads.notesHint")}>
            <LeadNotes id={lead.id} notes={lead.adminNotes} />
          </Panel>
          <DeleteLead id={lead.id} name={lead.name} />
        </div>
        <div className="min-w-0 space-y-6">
          <Panel title={t("leads.shortlist")} hint={t("leads.shortlistHint")}>
            {picked.length > 0 && (
              <>
                <ul className="divide-y">
                  {picked.map((listing) => (
                    <HomeRow
                      key={listing.id}
                      lead={lead}
                      campus={campus}
                      home={{ listing, commute: mockTransitEstimate(listing, university), issues: homeIssues(lead, listing) }}
                    />
                  ))}
                </ul>
                <ShortlistLink token={lead.shortlistToken} />
              </>
            )}
          </Panel>
          <Panel title={t("leads.suggestions")}>
            <form role="search" className="flex gap-2">
              <Input
                key={q}
                type="search"
                name="q"
                defaultValue={q}
                maxLength={80}
                aria-label={t("admin.search")}
                placeholder={t("admin.search")}
                className="h-10"
              />
              <Button type="submit" variant="outline" className="h-10 px-4">
                {t("admin.search")}
              </Button>
            </form>
            {suggestions.length ? (
              <ul className="divide-y">
                {suggestions.map((home) => (
                  <HomeRow key={home.listing.id} lead={lead} campus={campus} home={home} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{t("admin.none")}</p>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
