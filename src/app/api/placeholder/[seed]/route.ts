import type { NextRequest } from "next/server";

/**
 * Deterministic SVG placeholder "photos" so the demo works offline with no image hosting.
 * Replaced by Supabase Storage URLs (listing-media bucket) once wired.
 */
const PALETTES = [
  ["#dbeafe", "#93c5fd", "#1e3a8a"],
  ["#fde68a", "#fbbf24", "#78350f"],
  ["#d1fae5", "#6ee7b7", "#065f46"],
  ["#fce7f3", "#f9a8d4", "#831843"],
  ["#e0e7ff", "#a5b4fc", "#312e81"],
  ["#ffedd5", "#fdba74", "#7c2d12"],
  ["#e2e8f0", "#94a3b8", "#0f172a"],
];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function scene(kind: string, fg: string, mid: string): string {
  switch (kind) {
    case "kitchen":
      return `<rect x="80" y="330" width="640" height="150" rx="10" fill="${fg}" opacity=".85"/>
        <rect x="110" y="355" width="120" height="100" rx="6" fill="${mid}"/><rect x="250" y="355" width="120" height="100" rx="6" fill="${mid}"/>
        <rect x="450" y="300" width="90" height="30" rx="6" fill="${fg}"/><circle cx="600" cy="315" r="18" fill="${mid}"/>
        <rect x="90" y="120" width="280" height="110" rx="8" fill="${fg}" opacity=".55"/>`;
    case "bathroom":
      return `<rect x="430" y="120" width="220" height="300" rx="14" fill="${fg}" opacity=".25"/>
        <circle cx="540" cy="170" r="28" fill="${fg}" opacity=".8"/>
        <rect x="130" y="300" width="170" height="160" rx="30" fill="#fff" opacity=".9"/>
        <rect x="160" y="150" width="110" height="120" rx="55" fill="#fff" opacity=".7"/>`;
    case "building":
      return `<rect x="230" y="90" width="340" height="420" rx="6" fill="${fg}" opacity=".85"/>
        ${Array.from({ length: 5 }, (_, r) => Array.from({ length: 4 }, (_, c) => `<rect x="${260 + c * 76}" y="${120 + r * 72}" width="48" height="44" rx="4" fill="${mid}" opacity=".9"/>`).join("")).join("")}
        <rect x="370" y="440" width="60" height="70" fill="${mid}"/>`;
    case "neighbourhood":
      return `<rect x="0" y="420" width="800" height="180" fill="${fg}" opacity=".35"/>
        <rect x="60" y="230" width="140" height="200" fill="${fg}" opacity=".8"/><rect x="230" y="170" width="160" height="260" fill="${fg}" opacity=".65"/>
        <rect x="420" y="260" width="120" height="170" fill="${fg}" opacity=".8"/><rect x="570" y="200" width="170" height="230" fill="${fg}" opacity=".6"/>
        <circle cx="680" cy="110" r="44" fill="#fff" opacity=".8"/>`;
    case "room":
    default:
      return `<rect x="470" y="90" width="230" height="200" rx="8" fill="#fff" opacity=".75"/>
        <line x1="585" y1="90" x2="585" y2="290" stroke="${mid}" stroke-width="6"/>
        <rect x="80" y="350" width="330" height="110" rx="16" fill="${fg}" opacity=".85"/>
        <rect x="80" y="320" width="110" height="50" rx="14" fill="#fff" opacity=".85"/>
        <rect x="500" y="380" width="200" height="16" rx="6" fill="${fg}"/><rect x="515" y="396" width="12" height="80" fill="${fg}"/><rect x="673" y="396" width="12" height="80" fill="${fg}"/>`;
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ seed: string }> }) {
  const { seed } = await params;
  const kind = req.nextUrl.searchParams.get("kind") ?? "room";
  const [bg, mid, fg] = PALETTES[hash(seed) % PALETTES.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" role="img" aria-label="${kind} placeholder">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${mid}"/></linearGradient></defs>
  <rect width="800" height="600" fill="url(#g)"/>
  <rect x="0" y="480" width="800" height="120" fill="${fg}" opacity=".08"/>
  ${scene(kind, fg, mid)}
</svg>`;
  return new Response(svg, {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
