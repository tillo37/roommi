import "server-only";
import { getLocale } from "next-intl/server";
import type { CardCommute } from "@/components/listings/listing-card";
import { getRepository } from "@/lib/data";
import { mockTransitEstimate } from "@/lib/domain/geo";
import type { TakeoverHome } from "@/lib/domain/takeover";
import type { Profile, UiLocale } from "@/lib/domain/types";
import { universityName } from "@/lib/domain/universities";
import { localizeListings } from "@/lib/listings/localize";
import { getStudentContext } from "@/lib/student-context";

export interface TakeoverItem {
  offer: TakeoverHome;
  commute: CardCommute | null;
}

/** Open offers in the reader's language, with the commute to their campus. */
export async function loadOpenTakeovers(user: Profile): Promise<TakeoverItem[]> {
  const repo = await getRepository();
  const offers = (await repo.listTakeovers(user.id)).filter((o) => o.status === "open");
  if (!offers.length) return [];
  const locale = (await getLocale()) as UiLocale;
  const [{ campus }, { listings }] = await Promise.all([
    getStudentContext(repo, user),
    localizeListings(
      offers.map((o) => o.listing),
      locale,
    ),
  ]);
  return offers.map((offer, i) => ({
    offer: { ...offer, listing: listings[i] },
    commute: campus ? { ...mockTransitEstimate(offer.listing, campus), campus: universityName(campus, locale) } : null,
  }));
}
