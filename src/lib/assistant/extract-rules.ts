import { findAnchor } from "@/lib/domain/geo";
import { findTermsInText } from "@/lib/domain/terms";
import type { ForeignerFlag, RoomType } from "@/lib/domain/types";
import { EMPTY_PREFERENCES, normalizePreferences, type DealBreaker, type MustHave, type Preferences } from "./schema";

/**
 * Deterministic preference extraction — the fallback when no ANTHROPIC_API_KEY is set,
 * and a baseline the tests pin down. Handles English + Korean, with a few Russian/Uzbek cues.
 */

const DEPOSIT_WORDS = /(deposit|보증금|보증|депозит|залог|zalog|depozit)/i;
const RENT_WORDS = /(monthly|month|rent|월세|в месяц|аренд|oylik|ijara)/i;

interface MoneyMention {
  krw: number;
  index: number;
  end: number;
}

/** Finds amounts like "500만", "500 만원", "1억", "5,000,000원", "₩450,000", "$400" (ignored), "5M won". */
export function findMoney(text: string): MoneyMention[] {
  const out: MoneyMention[] = [];
  const re =
    /(\d+(?:[.,]\d+)?)\s*억(?:\s*(\d[\d,]*)\s*만)?|(\d[\d,]*(?:\.\d+)?)\s*(만\s*원?|man(?:won)?\b)|₩\s?(\d[\d,]*(?:\.\d+)?)\s*([mk])?\b|(\d[\d,]*(?:\.\d+)?)\s*([mk])?\s*(?:won|krw|원)\b/gi;
  for (const m of text.matchAll(re)) {
    let krw = 0;
    if (m[1]) {
      krw = parseFloat(m[1].replace(",", ".")) * 100_000_000 + (m[2] ? parseInt(m[2].replace(/,/g, ""), 10) * 10_000 : 0);
    } else if (m[3]) {
      krw = parseFloat(m[3].replace(/,/g, "")) * 10_000;
    } else if (m[5]) {
      krw = scaled(m[5], m[6]);
    } else if (m[7]) {
      krw = scaled(m[7], m[8]);
    }
    if (krw > 0) out.push({ krw: Math.round(krw), index: m.index ?? 0, end: (m.index ?? 0) + m[0].length });
  }
  return out;
}

function scaled(num: string, unit: string | undefined): number {
  const n = parseFloat(num.replace(/,/g, ""));
  if (unit?.toLowerCase() === "m") return n * 1_000_000;
  if (unit?.toLowerCase() === "k") return n * 1_000;
  return n;
}

/** Assigns each amount to deposit or rent by the nearest keyword, falling back to magnitude. */
function assignMoney(text: string, mentions: MoneyMention[]): { deposit: number | null; rent: number | null } {
  let deposit: number | null = null;
  let rent: number | null = null;
  for (const m of mentions) {
    const before = text.slice(Math.max(0, m.index - 30), m.index);
    const after = text.slice(m.end, m.end + 25);
    // Gap (in chars) between a keyword and the amount. A keyword *after* the amount that is
    // itself followed by another number labels that next amount ("월세 60만 보증금 1000만").
    const nearestBefore = (re: RegExp) => {
      const found = [...before.matchAll(new RegExp(re.source, "gi"))].pop();
      return found ? before.length - ((found.index ?? 0) + found[0].length) : Infinity;
    };
    const nearestAfter = (re: RegExp) => {
      for (const found of after.matchAll(new RegExp(re.source, "gi"))) {
        const tail = after.slice((found.index ?? 0) + found[0].length, (found.index ?? 0) + found[0].length + 4);
        if (!/\d/.test(tail)) return (found.index ?? 0) + 0.5; // prefer a preceding label on ties
      }
      return Infinity;
    };
    const dDist = Math.min(nearestBefore(DEPOSIT_WORDS), nearestAfter(DEPOSIT_WORDS));
    const rDist = Math.min(nearestBefore(RENT_WORDS), nearestAfter(RENT_WORDS));
    let kind: "deposit" | "rent";
    if (dDist === Infinity && rDist === Infinity) kind = m.krw >= 1_500_000 ? "deposit" : "rent";
    else kind = dDist <= rDist ? "deposit" : "rent";
    if (kind === "deposit" && deposit === null) deposit = m.krw;
    else if (kind === "rent" && rent === null) rent = m.krw;
    else if (deposit === null) deposit = m.krw;
    else if (rent === null) rent = m.krw;
  }
  return { deposit, rent };
}

const MONTHS: Array<[RegExp, number]> = [
  [/\b(january|jan)\b|1월|январ|yanvar/i, 1],
  [/\b(february|feb)\b|2월|феврал|fevral/i, 2],
  [/\b(march|mar)\b|3월|март|mart/i, 3],
  [/\b(april|apr)\b|4월|апрел|aprel/i, 4],
  [/\bmay\b|5월|\bмая\b|\bмай\b|\bmay\b/i, 5],
  [/\b(june|jun)\b|6월|июн|iyun/i, 6],
  [/\b(july|jul)\b|7월|июл|iyul/i, 7],
  [/\b(august|aug)\b|8월|август|avgust/i, 8],
  [/\b(september|sept|sep)\b|9월|сентябр|sentabr/i, 9],
  [/\b(october|oct)\b|10월|октябр|oktabr/i, 10],
  [/\b(november|nov)\b|11월|ноябр|noyabr/i, 11],
  [/\b(december|dec)\b|12월|декабр|dekabr/i, 12],
];

export function extractMoveIn(text: string, today: string): string | null {
  const iso = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (iso) return iso[0];
  if (/\b(asap|now|immediately|right away)\b|당장|바로|즉시|срочно|hozir/i.test(text)) return today;
  if (/next month|다음\s*달|следующ\w* месяц|keyingi oy/i.test(text)) {
    const [y, m] = today.split("-").map(Number);
    return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  }
  // Check 10/11/12월 before 1/2월 so "11월" isn't read as "1월".
  const ordered = [...MONTHS].sort((a, b) => b[1] - a[1]);
  for (const [re, month] of ordered) {
    if (re.test(text) && /(mov|move|입주|이사|from|start|заезд|переезд|ko'ch|in\s)/i.test(text)) {
      const [y, m] = today.split("-").map(Number);
      const year = month >= m ? y : y + 1;
      return `${year}-${String(month).padStart(2, "0")}-01`;
    }
  }
  return null;
}

const NEG_BEFORE = /(no|not|without|avoid|don'?t want|never|non|hate|except|нет|не|без|emas|kerak emas)\s*(?:a\s+|any\s+)?$/i;
const NEG_AFTER = /^\s*(아닌|아니|싫|제외|빼고|x\b|ㄴㄴ|안\s*돼|no\b|emas)/i;

function negatedMention(text: string, re: RegExp): boolean {
  for (const m of text.matchAll(new RegExp(re.source, "gi"))) {
    const i = m.index ?? 0;
    const before = text.slice(Math.max(0, i - 18), i);
    const after = text.slice(i + m[0].length, i + m[0].length + 8);
    if (NEG_BEFORE.test(before) || NEG_AFTER.test(after)) return true;
  }
  return false;
}

const ROOM_PATTERNS: Array<[RoomType, RegExp]> = [
  ["one_room", /one[\s-]?room|원룸|studio|single room|odnushka/i],
  ["two_room", /two[\s-]?room|투룸|2[\s-]?room|two bedroom|2 bedroom/i],
  ["officetel", /officetel|오피스텔/i],
  ["share_house", /share[\s-]?house|쉐어|셰어|flatshare|shared house/i],
  ["hasuk", /hasuk|하숙|homestay|home[\s-]?stay|boarding house/i],
];

const MUST_PATTERNS: Array<[MustHave, RegExp]> = [
  ["sunlight", /sun|bright|light|햇빛|햇볕|채광|남향|солн|светл|quyosh/i],
  ["quiet", /quiet|silent|peaceful|조용|тих|tinch/i],
  ["near_station", /near (the )?(subway|station|metro)|close to (the )?(subway|station|metro)|역세권|역 근처|역까지|у метро|metro yaqin/i],
  ["furnished", /furnished|full[\s-]?option|풀옵션|мебел|mebel/i],
  ["washer", /washer|washing machine|세탁기|стиральн/i],
  ["aircon", /air[\s-]?con|a\/c|에어컨|кондиц/i],
  ["pets", /\bpets?\b|\bdog\b|\bcat\b|반려|강아지|고양이|собак|кошк|mushuk/i],
  ["elevator", /elevator|lift|엘리베이터|лифт/i],
  ["security", /secur|safe|cctv|보안|안전|безопас|xavfsiz/i],
  ["internet_included", /internet included|wifi included|인터넷 포함/i],
  ["low_maintenance_fee", /low maintenance|cheap maintenance|관리비 (적|싼|저렴)/i],
  ["large_space", /\b(big|large|spacious)\b|넓은|넓|просторн|katta/i],
];

const FLAG_PATTERNS: Array<[ForeignerFlag, RegExp]> = [
  ["noGuarantorNeeded", /guarantor|보증인|поручител/i],
  ["lowDepositAvailable", /low deposit|no deposit|small deposit|저보증|무보증|без залога/i],
  ["goodForSharing", /roommate|flatmate|share with (a )?friend|for two|2 people|two (students|people)|룸메|같이 살|вдвоём|sosed/i],
];

export function extractPreferencesByRules(text: string, today: string): Preferences {
  const p: Preferences = structuredClone(EMPTY_PREFERENCES);

  const { deposit, rent } = assignMoney(text, findMoney(text));
  p.maxDeposit = deposit;
  p.maxMonthlyRent = rent;

  const anchor = findAnchor(text);
  if (anchor) p.anchor = { anchorId: anchor.id, name: anchor.name };

  const commute = text.match(
    /(?:within|under|less than|max(?:imum)?|up to|≤)\s*(\d{1,3})\s*(?:min|minutes|분)|(\d{1,3})\s*(?:min|minutes|분)\s*(?:commute|이내|안|by|from|to|max)/i,
  );
  if (commute) p.maxCommuteMinutes = Number(commute[1] ?? commute[2]);

  p.roomTypes = ROOM_PATTERNS.filter(([, re]) => re.test(text)).map(([t]) => t);

  // Deal-breakers first, so "no 반지하" is not mistaken for a wish.
  const deal: DealBreaker[] = [];
  if (negatedMention(text, /반지하|semi[\s-]?basement|basement|banjiha|полуподвал|подвал/)) deal.push("semi_basement");
  if (negatedMention(text, /전세|jeonse/)) deal.push("jeonse");
  if (negatedMention(text, /shar(?:ed|ing)\s*(?:bathroom|kitchen|facilities)|share[\s-]?house|쉐어|하숙|hasuk/))
    deal.push("shared_facilities");
  if (negatedMention(text, /noise|noisy|시끄|шум/)) deal.push("noisy");
  if (negatedMention(text, /north[\s-]?facing|북향/)) deal.push("north_facing");
  if (negatedMention(text, /mold|mould|곰팡이|плесен/)) deal.push("mold");
  p.dealBreakers = deal;

  p.mustHaves = MUST_PATTERNS.filter(([key, re]) => {
    if (key === "quiet" && deal.includes("noisy")) return true;
    return re.test(text);
  }).map(([k]) => k);
  // A negated share house shouldn't count as a requested room type.
  if (deal.includes("shared_facilities")) p.roomTypes = p.roomTypes.filter((r) => r !== "share_house" && r !== "hasuk");

  p.moveInDate = extractMoveIn(text, today);

  const lease = text.match(/(\d{1,2})\s*(?:months?|개월|мес|oy)\b/i);
  if (lease) p.leaseMonths = Number(lease[1]);
  else if (/semester|한\s*학기|一学期|семестр|semestr|học kỳ|улирал/i.test(text)) p.leaseMonths = 6;
  else if (/one year|1 year|1년/i.test(text)) p.leaseMonths = 12;

  p.flags = FLAG_PATTERNS.filter(([, re]) => re.test(text)).map(([f]) => f);

  const looksLikeQuestion = /\?|^(what|how|why|is|are|can|should|explain|difference)\b|뭐|무엇|차이|어떻게|왜|что такое|как |nima/i.test(
    text.trim(),
  );
  if (looksLikeQuestion && (findTermsInText(text).length > 0 || /risk|safe|scam|위험|사기|риск/i.test(text))) {
    p.question = text.trim();
  }

  return normalizePreferences(p);
}
