import { isConnected } from "@/lib/backend";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SEED_UNIVERSITIES } from "@/lib/domain/universities";
import { Logo } from "./logo";

const COLUMNS = [
  {
    key: "students",
    links: [
      ["/", "explore"],
      ["/takeovers", "takeover"],
      ["/find", "concierge"],
      ["/assistant", "aiSearch"],
      ["/map", "mapSearch"],
      ["/moving", "moving"],
    ],
  },
  {
    key: "landlords",
    links: [
      ["/landlord/listings/new", "listYourRoom"],
      ["/landlord", "dashboard"],
      ["/landlord/requests", "requests"],
    ],
  },
  {
    key: "company",
    links: [
      ["/profile", "glossary"],
      ["/onboarding", "signUp"],
    ],
  },
] as const;

export async function SiteFooter() {
  const t = await getTranslations("shell");
  const pilot = SEED_UNIVERSITIES.filter((u) => u.cluster === "incheon");
  return (
    <footer className="mt-12 border-t bg-card pb-24 md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:px-10 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-3 lg:col-span-2">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">{t("footerTagline")}</p>
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("universities")}</p>
          <ul className="flex flex-wrap gap-1.5">
            {pilot.map((u) => (
              <li key={u.id}>
                <Link
                  href={`/?campus=${u.id}`}
                  className="inline-flex rounded-full border bg-background px-3 py-1 text-xs font-medium hover:border-primary/50 hover:text-primary"
                >
                  {u.nameEn}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.key} aria-label={t(`columns.${col.key}`)} className="space-y-3">
            <p className="text-sm font-semibold">{t(`columns.${col.key}`)}</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {col.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-foreground">
                    {t(`links.${label}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t">
        <p className="mx-auto max-w-7xl px-4 py-4 md:px-10 text-xs text-muted-foreground">
          {isConnected ? t("footerTagline") : t("demoNote")}
        </p>
      </div>
    </footer>
  );
}
