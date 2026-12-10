/** Money helpers. All amounts are integer KRW. */

/** 5_000_000 → "500만", 120_000_000 → "1억 2,000만", 0 → "0". */
export function formatManwon(krw: number): string {
  if (krw === 0) return "0";
  const man = Math.round(krw / 10_000);
  const eok = Math.floor(man / 10_000);
  const rest = man % 10_000;
  if (eok > 0) {
    return rest > 0 ? `${eok}억 ${rest.toLocaleString("en-US")}만` : `${eok}억`;
  }
  return `${man.toLocaleString("en-US")}만`;
}

/** 5_000_000 → "₩5,000,000". */
export function formatWon(krw: number): string {
  return `₩${krw.toLocaleString("en-US")}`;
}

/** Compact Latin form for foreigners: 5_000_000 → "₩5M", 450_000 → "₩450K". */
export function formatWonCompact(krw: number): string {
  if (krw >= 100_000_000) return `₩${trim(krw / 1_000_000)}M`;
  if (krw >= 1_000_000) return `₩${trim(krw / 1_000_000)}M`;
  if (krw >= 1_000) return `₩${trim(krw / 1_000)}K`;
  return `₩${krw}`;
}

function trim(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
}

/** 1 평 = 3.3058 m². */
export function m2ToPyeong(m2: number): number {
  return Math.round((m2 / 3.3058) * 10) / 10;
}

/** Total monthly housing cost the tenant actually pays. */
export function monthlyTotal(l: { monthlyRent: number; maintenanceFee: number }): number {
  return l.monthlyRent + l.maintenanceFee;
}
