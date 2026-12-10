/** Sized URL for remote photos that support on-the-fly resizing (Unsplash); other URLs pass through. */
export function sizedPhoto(url: string, width: number): string {
  if (!url.startsWith("https://images.unsplash.com/")) return url;
  const base = url.split("?")[0];
  return `${base}?w=${width}&q=72&auto=format&fit=crop`;
}

export function photoSrcSet(url: string, widths: number[]): string | undefined {
  if (!url.startsWith("https://images.unsplash.com/")) return undefined;
  return widths.map((w) => `${sizedPhoto(url, w)} ${w}w`).join(", ");
}
