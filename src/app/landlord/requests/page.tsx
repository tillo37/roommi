import { getTranslations } from "next-intl/server";
import { ViewingRequestCard } from "@/components/landlord/viewing-request-card";
import { getRepository } from "@/lib/data";
import { getCurrentUser } from "@/lib/session";

export default async function LandlordRequestsPage() {
  const repo = getRepository();
  const user = await getCurrentUser();
  const t = await getTranslations("landlord");
  const [requests, profiles, listings] = await Promise.all([
    repo.listViewingRequests(user.id),
    repo.listProfiles(),
    repo.listListings({ ownerId: user.id, statuses: ["published", "draft", "archived"] }),
  ]);
  const mine = requests.filter((r) => r.landlordId === user.id);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="font-heading text-2xl font-bold">{t("viewingRequests")}</h1>
      {mine.length === 0 && <p className="rounded-2xl border border-dashed p-6 text-center text-muted-foreground">{t("noRequests")}</p>}
      {mine.map((r) => (
        <ViewingRequestCard
          key={r.id}
          request={r}
          tenantName={profiles.find((p) => p.id === r.tenantId)?.displayName ?? ""}
          listingTitle={listings.find((l) => l.id === r.listingId)?.title ?? ""}
          canRespond
        />
      ))}
    </div>
  );
}
