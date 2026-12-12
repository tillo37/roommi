import { getLocale, getTranslations } from "next-intl/server";
import { LeaseRequestCard } from "@/components/lease/lease-request-card";
import { ViewingRequestCard } from "@/components/landlord/viewing-request-card";
import { getRepository } from "@/lib/data";
import { universityName } from "@/lib/domain/universities";
import { getCurrentUser } from "@/lib/session";

export default async function LandlordRequestsPage() {
  const repo = await getRepository();
  const user = await getCurrentUser();
  const locale = await getLocale();
  const t = await getTranslations();
  const [requests, leaseRequests, profiles, listings, students, universities] = await Promise.all([
    repo.listViewingRequests(user.id),
    repo.listLeaseRequests(user.id),
    repo.listProfiles(),
    repo.listListings({ ownerId: user.id, statuses: ["published", "draft", "archived"] }),
    repo.listApplicants(),
    repo.listUniversities(),
  ]);
  const mine = requests.filter((r) => r.landlordId === user.id);
  const incoming = leaseRequests
    .filter((r) => r.landlordId === user.id)
    .sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  const titleOf = (id: string) => listings.find((l) => l.id === id)?.title ?? "";

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <section className="space-y-4" aria-labelledby="lease-requests">
        <h1 id="lease-requests" className="font-heading text-2xl font-bold">
          {t("leaseRequest.incomingTitle")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("leaseRequest.incomingHint")}</p>
        {incoming.length === 0 && (
          <p className="rounded-2xl border border-dashed p-6 text-center text-muted-foreground">{t("leaseRequest.none")}</p>
        )}
        {incoming.map((r) => {
          const sp = students.find((s) => s.userId === r.tenantId);
          const uni = sp ? universities.find((u) => u.id === sp.universityId) : undefined;
          return (
            <LeaseRequestCard
              key={r.id}
              request={r}
              viewer="landlord"
              listingTitle={titleOf(r.listingId)}
              student={{
                name: profiles.find((p) => p.id === r.tenantId)?.displayName ?? "",
                university: uni ? universityName(uni, locale) : null,
                degree: sp ? t(`student.degrees.${sp.degreeLevel}`) : null,
                verification: sp?.verified ? "verified" : "none",
              }}
            />
          );
        })}
      </section>

      <section className="space-y-4" aria-labelledby="viewing-requests">
        <h2 id="viewing-requests" className="font-heading text-xl font-bold">
          {t("landlord.viewingRequests")}
        </h2>
        {mine.length === 0 && (
          <p className="rounded-2xl border border-dashed p-6 text-center text-muted-foreground">{t("landlord.noRequests")}</p>
        )}
        {mine.map((r) => (
          <ViewingRequestCard
            key={r.id}
            request={r}
            tenantName={profiles.find((p) => p.id === r.tenantId)?.displayName ?? ""}
            listingTitle={titleOf(r.listingId)}
            canRespond
          />
        ))}
      </section>
    </div>
  );
}
