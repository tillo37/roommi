import { getTranslations } from "next-intl/server";
import { TakeoverCard } from "@/components/takeover/takeover-card";
import { loadOpenTakeovers } from "@/lib/search/takeovers";
import { getCurrentUser } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("takeover");
  return { title: t("title") };
}

export default async function TakeoversPage() {
  const user = await getCurrentUser();
  const [items, t] = await Promise.all([loadOpenTakeovers(user), getTranslations()]);
  return (
    <div className="space-y-6">
      <header className="space-y-2 pt-2">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-balance md:text-3xl">{t("takeover.title")}</h1>
        <p className="max-w-2xl text-pretty text-muted-foreground">{t("takeover.subtitle")}</p>
      </header>
      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">{t("takeover.empty")}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.offer.id}>
              <TakeoverCard {...item} />
            </li>
          ))}
        </ul>
      )}
      <p className="max-w-2xl text-xs text-muted-foreground">
        {t("takeover.legalNote")} {items.some((i) => i.commute) && t("explore.commuteDisclaimer")}
      </p>
    </div>
  );
}
