/**
 * Free-licence interior and city photos for the demo listings (Unsplash License: free to use, attribution
 * appreciated, not required). Hotlinked from images.unsplash.com as Unsplash asks; each has its source page
 * for the credit line. Landlord uploads will replace these once Supabase Storage is wired.
 */
export interface StockPhoto {
  id: string;
  /** images.unsplash.com base URL (no query). */
  src: string;
  photographer: string | null;
}

const p = (id: string, photo: string, photographer: string | null = null): StockPhoto => ({
  id,
  src: `https://images.unsplash.com/photo-${photo}`,
  photographer,
});

/** Bedrooms / studios / living rooms — used as listing covers. */
export const ROOM_PHOTOS: StockPhoto[] = [
  p("f_mWO1Spf4w", "1776348065117-02285a905b0b", "Marc Wieland"),
  p("WDUtNbot6Qw", "1638454668466-e8dbd5462f20", "Lotus Design N Print"),
  p("rS0d3l1YRgI", "1743867806566-216c945320cb"),
  p("Xdk7tFHP6kU", "1584116831190-7a5b2765a30a", "Joseph Greve"),
  p("hkCXcR2mcds", "1764760764956-fcb78be107a5"),
  p("Vpuh61uaDHM", "1788396408394-b8e46d19272c"),
  p("3lQautLFzMs", "1761551250944-b415df375483"),
  p("vFYK8li2V_s", "1771627278473-fbe123ee865a"),
  p("oi1W6pT5sPI", "1661006112431-26a5f60547a3", "Karl Hedin"),
  p("z5RX9BzlDsU", "1649797375414-613144f2d124", "Matthieu Beaumont"),
  p("pI5nLjxkyoQ", "1792628952803-bf6543dde3f6"),
];

export const KITCHEN_PHOTOS: StockPhoto[] = [
  p("HZgSvndfakc", "1774716925718-82ea2f2eb01b", "Lukáš Parničan"),
  p("slfL-x_7sSw", "1674217444141-d8ca3bc66584", "David Libeert"),
  p("gijwI4X-7ig", "1610276173132-c47d148ab626", "Simona Sergi"),
  p("PkepZpGteGQ", "1643949915134-73a4c880f7c7"),
  p("xLEQEF3cC1s", "1781249144275-c04daed37031", "Irena Oze"),
];

export const ENTRANCE_PHOTOS: StockPhoto[] = [p("SHkDczBiHMk", "1662986787347-52ebbf223519")];

/** Songdo / Incheon neighbourhood shots. */
export const CITY_PHOTOS: StockPhoto[] = [
  p("VNlbnaaMEgA", "1446733993804-c62a351c7239", "Hon Kim"),
  p("qHX39oyRNyY", "1671959670540-d56f2849a375", "Daesun Kim"),
  p("QupbhLRtQiw", "1646316861452-9ac81aa6b504", "Daesun Kim"),
];

/** Songdo at night. Its dark sky blends into the page. */
export const HERO_PHOTO = CITY_PHOTOS[1];

export function unsplashPage(id: string): string {
  return `https://unsplash.com/photos/${id}`;
}
