import { getLocale, getTranslations } from "next-intl/server";
import { CompareBar } from "@/components/listings/compare-bar";
import { ListingCard } from "@/components/listings/listing-card";
import { getRepository } from "@/lib/data";
import { localizeListings } from "@/lib/listings/localize";
import type { UiLocale } from "@/lib/domain/types";
import { getCurrentUser } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("explore");
  return { title: t("saved") };
}

export default async function SavedPage() {
  const user = await getCurrentUser();
  const repo = await getRepository();
  const ids = await repo.listFavoriteIds(user.id);
  const { listings } = await localizeListings(
    (await repo.getListingsByIds(ids)).filter((l) => l.status === "published"),
    (await getLocale()) as UiLocale,
  );
  const t = await getTranslations("explore");
  return (
    <div className="space-y-4">
      <h1 className="font-heading text-2xl font-bold">{t("saved")}</h1>
      {listings.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">{t("savedEmpty")}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => (
            <li key={l.id}>
              <ListingCard listing={l} saved />
            </li>
          ))}
        </ul>
      )}
      <CompareBar />
    </div>
  );
}
