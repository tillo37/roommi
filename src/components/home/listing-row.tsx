import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ListingCard, type CardCommute } from "@/components/listings/listing-card";
import type { Listing } from "@/lib/domain/types";

export interface RowItem {
  listing: Listing;
  commute: CardCommute | null;
  fits: boolean | null;
}

/** Horizontally scrolling row of listing cards with a heading and a "see all" link. */
export function ListingRow({ title, href, seeAll, items, favorites }: { title: ReactNode; href: string; seeAll: string; items: RowItem[]; favorites: Set<string> }) {
  if (items.length === 0) return null;
  const id = `row-${href.replace(/[^a-z0-9]/gi, "")}`;
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <h2 id={id} className="font-heading text-xl font-bold md:text-2xl">{title}</h2>
        <Link href={href} className="inline-flex shrink-0 items-center text-sm font-semibold text-primary hover:underline">
          {seeAll}
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>
      <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-2">
        {items.map((r) => (
          <li key={r.listing.id} className="w-[78%] shrink-0 snap-start sm:w-[45%] lg:w-[31%]">
            <ListingCard listing={r.listing} saved={favorites.has(r.listing.id)} commute={r.commute} fits={r.fits} />
          </li>
        ))}
      </ul>
    </section>
  );
}
