import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { TakeoverCard } from "@/components/takeover/takeover-card";
import { loadOpenTakeovers } from "@/lib/search/takeovers";
import { getCurrentUser } from "@/lib/session";

const SHOWN = 4;

/** Leases that students are leaving early. Only students can take one over, so nobody else sees this. */
export async function TakeoverRow() {
  const user = await getCurrentUser();
  if (user.role !== "tenant") return null;
  const [items, t] = [await loadOpenTakeovers(user), await getTranslations()];
  if (!items.length) return null;
  return (
    <section aria-labelledby="row-takeovers" className="reveal space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="row-takeovers" className="font-heading text-xl font-bold md:text-2xl">
            {t("takeover.title")}
          </h2>
          <p className="mt-1 max-w-xl text-sm text-pretty text-muted-foreground">{t("takeover.subtitle")}</p>
        </div>
        <Link href="/takeovers" className="inline-flex shrink-0 items-center text-sm font-semibold text-primary hover:underline">
          {t("home.seeAll")}
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.slice(0, SHOWN).map((item) => (
          <li key={item.offer.id}>
            <TakeoverCard {...item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
