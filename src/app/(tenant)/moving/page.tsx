import {
  Building2,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe2,
  KeyRound,
  Languages,
  MapPin,
  Phone,
  Truck,
  Wifi,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { cancelMovingRequest } from "@/app/actions";
import { MovingPlanner } from "@/components/moving/moving-planner";
import { getRepository } from "@/lib/data";
import { formatManwon } from "@/lib/domain/money";
import { todayIso } from "@/lib/domain/rent";
import { BASE_PRICE, MOVE_SERVICES, MOVING_SOURCES } from "@/lib/moving/estimate";
import { MOVING_PROVIDERS } from "@/lib/moving/providers";
import { getCurrentUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("moving");
  return { title: t("title") };
}

function Section({ id, title, hint, children }: { id: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div>
        <h2 id={id} className="font-heading text-xl font-bold">
          {title}
        </h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary hover:underline"
    >
      {children}
      <ExternalLink className="size-3.5" aria-hidden />
    </a>
  );
}

export default async function MovingPage() {
  const repo = await getRepository();
  const user = await getCurrentUser();
  const t = await getTranslations("moving");
  const format = await getFormatter();
  const today = todayIso();

  const [leases, requests] = await Promise.all([repo.listLeases(user.id), repo.listMovingRequests(user.id)]);
  const lease = leases.find((l) => l.tenantId === user.id && l.status === "active") ?? null;
  const currentHome = lease ? await repo.getListing(lease.listingId) : null;
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

  const tasks = [
    { key: "address", icon: MapPin, href: "https://www.hikorea.go.kr" },
    { key: "confirmedDate", icon: FileText, href: "https://www.iros.go.kr" },
    { key: "utilities", icon: Zap },
    { key: "internet", icon: Wifi },
    { key: "deposit", icon: KeyRound, internal: lease ? `/leases/${lease.id}` : "/leases" },
    { key: "help", icon: Phone, tel: "1345" },
  ] as const;

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <header className="space-y-2">
        <h1 className="flex items-center gap-2 font-heading text-3xl font-bold">
          <Truck className="size-8 text-primary" aria-hidden />
          {t("title")}
        </h1>
        <p className="max-w-2xl text-muted-foreground">{t("subtitle")}</p>
        <p className="max-w-2xl rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">{t("disclaimer")}</p>
      </header>

      <Section id="mv-services" title={t("servicesTitle")}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {MOVE_SERVICES.map((s) => (
            <li key={s} className="flex flex-col gap-2 rounded-2xl border bg-card p-4">
              <span className="w-fit rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                {t(`services.${s}.who`)}
              </span>
              <p className="font-semibold leading-snug">{t(`services.${s}.name`)}</p>
              <p className="flex-1 text-sm text-muted-foreground">{t(`services.${s}.desc`)}</p>
              <p className="text-sm font-semibold">
                {t("typicalRange", { min: `₩${formatManwon(BASE_PRICE[s].min)}`, max: `₩${formatManwon(BASE_PRICE[s].max)}` })}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <MovingPlanner
        leaseId={lease?.id ?? null}
        defaultFrom={currentHome?.addressKo ?? ""}
        defaultLanguage={user.preferredLanguage}
        minDate={tomorrow}
      />

      {requests.length > 0 && (
        <Section id="mv-requests" title={t("myRequests.title")}>
          <ul className="divide-y rounded-2xl border bg-card">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {format.dateTime(new Date(`${r.moveDate}T00:00:00`), { dateStyle: "medium" })} · {t(`services.${r.service}.name`)}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {r.fromAddress} → {r.toAddress}
                  </p>
                  <p className="text-sm">
                    {t("myRequests.estimate", { min: `₩${formatManwon(r.estimateMin)}`, max: `₩${formatManwon(r.estimateMax)}` })}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-semibold",
                      r.status === "submitted" ? "bg-warning/10 text-warning" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {t(`myRequests.status.${r.status}`)}
                  </span>
                  {r.status === "submitted" && (
                    <form action={cancelMovingRequest.bind(null, r.id)}>
                      <button type="submit" className="h-10 rounded-lg px-3 text-sm font-medium text-destructive hover:bg-destructive/10">
                        {t("myRequests.cancel")}
                      </button>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section id="mv-providers" title={t("providersTitle")} hint={t("providersHint")}>
        <ul className="grid gap-3 md:grid-cols-2">
          {MOVING_PROVIDERS.map((p) => (
            <li key={p.id} className="flex flex-col gap-2 rounded-2xl border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{p.name}</p>
                {p.english && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
                    <Languages className="size-3" aria-hidden />
                    {t("englishSupport")}
                  </span>
                )}
              </div>
              <p className="flex-1 text-sm text-muted-foreground">{t(`providers.${p.id}`)}</p>
              <p className="flex flex-wrap gap-1.5 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5">
                  <Globe2 className="size-3" aria-hidden />
                  {t(`providerArea.${p.area}`)}
                </span>
                <span className="rounded-full bg-muted px-2 py-0.5">{t(`providerBooking.${p.booking}`)}</span>
                {p.services.map((s) => (
                  <span key={s} className="rounded-full border px-2 py-0.5">
                    {t(`services.${s}.name`)}
                  </span>
                ))}
              </p>
              <ExtLink href={p.url}>{t("visit", { name: p.name })}</ExtLink>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="mv-paperwork" title={t("checklistTitle")} hint={t("checklistHint")}>
        <ol className="grid gap-3 md:grid-cols-2">
          {tasks.map(({ key, icon: Icon, ...rest }, i) => (
            <li key={key} className="flex gap-3 rounded-2xl border bg-card p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 space-y-1">
                <p className="font-semibold">
                  <span className="text-muted-foreground">{i + 1}. </span>
                  {t(`tasks.${key}.title`)}
                </p>
                <p className="text-sm text-muted-foreground">{t(`tasks.${key}.desc`)}</p>
                {"href" in rest && <ExtLink href={rest.href}>{t(`tasks.${key as "address" | "confirmedDate"}.link`)}</ExtLink>}
                {"internal" in rest && (
                  <Link
                    href={rest.internal}
                    className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary hover:underline"
                  >
                    <CheckCircle2 className="size-3.5" aria-hidden />
                    {t("tasks.deposit.link")}
                  </Link>
                )}
                {"tel" in rest && (
                  <a
                    href={`tel:${rest.tel}`}
                    className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary hover:underline"
                  >
                    <Phone className="size-3.5" aria-hidden />
                    {rest.tel}
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <footer className="space-y-1 border-t pt-4 text-xs text-muted-foreground">
        <p className="flex items-center gap-1 font-semibold">
          <Building2 className="size-3.5" aria-hidden />
          {t("sourcesTitle")} ({today.slice(0, 7)})
        </p>
        <ul className="space-y-0.5">
          {MOVING_SOURCES.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </footer>
    </div>
  );
}
