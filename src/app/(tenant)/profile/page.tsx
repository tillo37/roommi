import { isConnected } from "@/lib/backend";
import { DemoReset } from "@/components/layout/demo-reset";
import { DEMO_TENANT_ID, seedProfiles } from "@/lib/data/mock/seed";
import { signOut } from "@/app/account-actions";
import {
  BookOpen,
  CalendarCheck,
  ChevronRight,
  FileText,
  GraduationCap,
  Heart,
  KeyRound,
  LayoutDashboard,
  Truck,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { setChatLanguage, setUiLocale, switchDemoUser } from "@/app/actions";
import { ThemeSelect } from "@/components/common/theme-select";
import { VerifiedStudentBadge } from "@/components/student/verified-badge";
import { dateText } from "@/lib/date-text";
import { formatManwon } from "@/lib/domain/money";
import { universityName } from "@/lib/domain/universities";
import { getRepository } from "@/lib/data";
import { TERM_KEYS, TERMS } from "@/lib/domain/terms";
import { termExplain, termName } from "@/lib/domain/terms-i18n";
import { LANGUAGES, UI_LOCALES } from "@/lib/domain/types";
import { LOCALE_NATIVE_NAMES } from "@/lib/locale-names";
import { getCurrentUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("profile");
  return { title: t("title") };
}

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-3xl border bg-card p-5">
      <div>
        <h2 className="font-heading text-lg font-bold">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

const pill = (on: boolean) =>
  cn(
    "h-11 w-full rounded-xl border px-3 text-sm font-medium transition-colors",
    on ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted",
  );

export default async function ProfilePage() {
  const repo = await getRepository();
  const user = await getCurrentUser();
  const locale = await getLocale();
  const t = await getTranslations();
  const format = await getFormatter();
  const [profiles, viewings, listings] = await Promise.all([
    isConnected ? [] : repo.listProfiles(),
    repo.listViewingRequests(user.id),
    repo.listListings({ statuses: ["published", "draft", "archived"] }),
  ]);
  const myViewings = viewings.filter((v) => v.tenantId === user.id);
  const student = user.role === "tenant" ? await repo.getStudentProfile(user.id) : null;
  const university = student ? await repo.getUniversity(student.universityId) : null;
  const dateFmt = (iso: string) => format.dateTime(new Date(`${iso}T00:00:00`), { year: "numeric", month: "short" });

  const links = [
    { href: "/saved", label: t("profile.saved"), icon: Heart },
    { href: "/leases", label: t("profile.myLeases"), icon: FileText },
    ...(user.role === "tenant" ? [{ href: "/takeovers", label: t("takeover.title"), icon: KeyRound }] : []),
    { href: "/moving", label: t("profile.moving"), icon: Truck },
    ...(user.role === "landlord" ? [{ href: "/landlord", label: t("profile.landlordDashboard"), icon: LayoutDashboard }] : []),
    ...(user.role === "admin" ? [{ href: "/admin", label: t("profile.adminDashboard"), icon: LayoutDashboard }] : []),
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="flex items-center gap-4">
        <span
          aria-hidden
          className="grid size-16 place-items-center rounded-full text-2xl font-bold text-white"
          style={{ backgroundColor: user.avatarColor }}
        >
          {user.displayName.slice(0, 1)}
        </span>
        <div>
          <h1 className="font-heading text-2xl font-bold">{user.displayName}</h1>
          <p className="text-sm text-muted-foreground">{t(`profile.${user.role}`)}</p>
        </div>
      </header>

      <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
        {links.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="flex h-14 items-center gap-3 px-4 hover:bg-muted/50">
              <Icon className="size-5 text-muted-foreground" aria-hidden />
              <span className="flex-1 font-medium">{label}</span>
              <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>

      {user.role === "tenant" && (
        <Card title={t("student.cardTitle")}>
          {student && university ? (
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <GraduationCap className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-semibold">{universityName(university, locale)}</p>
                  <p className="text-sm text-muted-foreground">
                    {t(`student.degrees.${student.degreeLevel}`)} · {dateFmt(student.programStart)} – {dateFmt(student.programEnd)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("student.budgetSummary", {
                      deposit: formatManwon(student.budgetDeposit),
                      monthly: formatManwon(student.budgetMonthly),
                    })}
                  </p>
                </div>
                <VerifiedStudentBadge status={student.verification.status} />
              </div>
              <Link
                href="/profile/student"
                className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                {t("student.editAndVerify")}
                <ChevronRight className="size-4" aria-hidden />
              </Link>
            </div>
          ) : (
            <Link href="/profile/student" className="flex items-center gap-3 rounded-xl bg-accent/60 p-3 text-sm font-medium">
              <GraduationCap className="size-5 text-primary" aria-hidden />
              <span className="flex-1">{t("student.completeCta")}</span>
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          )}
        </Card>
      )}

      {user.role === "tenant" && (
        <Card title={t("profile.viewings")}>
          {myViewings.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("viewing.none")}</p>
          ) : (
            <ul className="space-y-2">
              {myViewings.map((v) => (
                <li key={v.id} className="flex items-center gap-3 rounded-xl bg-muted/50 p-3 text-sm">
                  <CalendarCheck className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <Link href={`/listings/${v.listingId}`} className="block truncate font-medium hover:underline">
                      {listings.find((l) => l.id === v.listingId)?.title}
                    </Link>
                    <span className="text-muted-foreground">
                      {v.acceptedSlot
                        ? t("viewing.acceptedFor", {
                            date: dateText(locale, new Date(v.acceptedSlot), {
                              month: "short",
                              day: "numeric",
                              hour: "numeric",
                              minute: "2-digit",
                            }),
                          })
                        : t(`viewing.status.${v.status}`)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Card title={t("profile.uiLanguage")}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {UI_LOCALES.map((l) => (
            <form key={l} action={setUiLocale.bind(null, l)}>
              <button type="submit" aria-pressed={locale === l} className={pill(locale === l)}>
                <span lang={l}>{LOCALE_NATIVE_NAMES[l]}</span>
              </button>
            </form>
          ))}
        </div>
      </Card>

      <Card title={t("profile.chatLanguage")} hint={t("profile.chatLanguageHint")}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {LANGUAGES.map((l) => (
            <form key={l} action={setChatLanguage.bind(null, l)}>
              <button type="submit" aria-pressed={user.preferredLanguage === l} className={pill(user.preferredLanguage === l)}>
                {t(`languages.${l}`)}
              </button>
            </form>
          ))}
        </div>
      </Card>

      <Card title={t("profile.theme")}>
        <ThemeSelect />
      </Card>

      {isConnected ? (
        <form action={signOut}>
          <button className={pill(false)}>{t("account.logout")}</button>
        </form>
      ) : (
        <Card title={t("profile.demoUser")} hint={t("account.demo")}>
          <DemoReset className={pill(false)} />
          <Link
            href="/onboarding"
            className="flex h-11 items-center gap-2 rounded-xl border border-dashed px-3 text-sm font-medium hover:bg-muted"
          >
            <UserPlus className="size-4" aria-hidden />
            {t("profile.newAccount")}
          </Link>
          {(["tenant", "landlord", "admin"] as const).map((role) => (
            <div key={role} className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase">{t(`profile.${role}`)}</p>
              <div className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2">
                {profiles
                  .filter(
                    (p) =>
                      p.role === role && (p.id === DEMO_TENANT_ID || p.role !== "tenant" || !seedProfiles.some((seed) => seed.id === p.id)),
                  )
                  .map((p) => (
                    <form key={p.id} action={switchDemoUser.bind(null, p.id)}>
                      <button
                        type="submit"
                        aria-pressed={p.id === user.id}
                        className={cn(pill(p.id === user.id), "flex items-center gap-2 text-left")}
                      >
                        <span
                          aria-hidden
                          className="grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold text-white"
                          style={{ backgroundColor: p.avatarColor }}
                        >
                          {p.displayName.slice(0, 1)}
                        </span>
                        <span className="truncate">{p.displayName}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{t(`languages.${p.preferredLanguage}`)}</span>
                      </button>
                    </form>
                  ))}
              </div>
            </div>
          ))}
        </Card>
      )}

      <Card title={t("profile.glossary")} hint={t("profile.glossaryHint")}>
        <ul className="divide-y">
          {TERM_KEYS.map((k) => (
            <li key={k}>
              <details className="group py-3">
                <summary className="flex cursor-pointer list-none items-center gap-2 font-medium">
                  <BookOpen className="size-4 text-muted-foreground" aria-hidden />
                  {TERMS[k].ko} <span className="text-sm font-normal text-muted-foreground">· {termName(k, locale)}</span>
                  <ChevronRight className="ml-auto size-4 transition-transform group-open:rotate-90" aria-hidden />
                </summary>
                <p className="mt-2 pl-6 text-sm leading-relaxed text-muted-foreground">{termExplain(k, locale)}</p>
              </details>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
