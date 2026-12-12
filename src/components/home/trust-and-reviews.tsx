import { BadgeCheck, FileText, ShieldCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";

const BENEFITS = [
  { key: "verified", Icon: BadgeCheck, soon: false },
  { key: "paperwork", Icon: FileText, soon: true },
  { key: "deposit", Icon: ShieldCheck, soon: true },
] as const;

const REVIEWS = ["r1", "r2", "r3"] as const;

export async function TrustSection() {
  const t = await getTranslations("home.trust");
  return (
    <section aria-labelledby="trust-title" className="reveal space-y-4 rounded-3xl border bg-card p-5 shadow-xs md:p-8">
      <h2 id="trust-title" className="font-heading text-xl font-bold md:text-2xl">
        {t("title")}
      </h2>
      <ul className="grid gap-3 sm:grid-cols-3">
        {BENEFITS.map(({ key, Icon, soon }) => (
          <li key={key} className="rounded-2xl bg-background p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              {soon && (
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">{t("comingSoon")}</span>
              )}
            </div>
            <p className="mt-3 font-semibold">{t(`${key}.title`)}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t(`${key}.text`)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function SampleReviews() {
  const t = await getTranslations("home.reviews");
  return (
    <section aria-labelledby="reviews-title" className="reveal space-y-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
        <h2 id="reviews-title" className="font-heading text-xl font-bold md:text-2xl">
          {t("title")}
        </h2>
        <span className="text-xs text-muted-foreground">{t("sampleNote")}</span>
      </div>
      <ul className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
        {REVIEWS.map((key) => (
          <li key={key} className="w-[80%] shrink-0 snap-start rounded-2xl border bg-card p-5 shadow-xs sm:w-[45%] lg:w-[32%]">
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              {t("sample")}
            </span>
            <blockquote className="mt-3 text-sm">“{t(`${key}.quote`)}”</blockquote>
            <p className="mt-3 text-sm font-semibold">{t(`${key}.who`)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
