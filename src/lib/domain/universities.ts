import type { University } from "./types";

/**
 * Seed universities. In Supabase these are rows in `universities`; adding a campus cluster
 * (Sinchon, Anam, Busan …) is a data change, not a code change. Coordinates are main-gate approximations.
 */
export const SEED_UNIVERSITIES: University[] = [
  // ── Pilot: Incheon ──────────────────────────────────────────────
  { id: "inha", nameEn: "Inha University", nameKo: "인하대학교", city: "Incheon", cluster: "incheon", lat: 37.4502, lng: 126.6535, isPartner: true, emailDomains: ["inha.edu", "inha.ac.kr"], aliases: ["inha", "인하대", "인하"] },
  { id: "inu", nameEn: "Incheon National University (Songdo)", nameKo: "인천대학교 송도캠퍼스", city: "Incheon", cluster: "incheon", lat: 37.3751, lng: 126.6328, isPartner: false, emailDomains: ["inu.ac.kr"], aliases: ["inu", "incheon national", "인천대"] },
  { id: "yonsei-intl", nameEn: "Yonsei University International Campus", nameKo: "연세대학교 국제캠퍼스", city: "Incheon", cluster: "incheon", lat: 37.3818, lng: 126.6694, isPartner: false, emailDomains: ["yonsei.ac.kr"], aliases: ["yonsei international", "yonsei songdo", "연세대 국제캠퍼스", "연세대 송도"] },
  { id: "suny-korea", nameEn: "SUNY Korea (Incheon Global Campus)", nameKo: "한국뉴욕주립대학교", city: "Incheon", cluster: "incheon", lat: 37.3766, lng: 126.6675, isPartner: true, emailDomains: ["sunykorea.ac.kr", "stonybrook.edu"], aliases: ["suny", "stony brook", "igc", "incheon global campus", "한국뉴욕주립대"] },
  { id: "gmu-korea", nameEn: "George Mason University Korea", nameKo: "조지메이슨대학교 송도캠퍼스", city: "Incheon", cluster: "incheon", lat: 37.3772, lng: 126.6666, isPartner: false, emailDomains: ["gmu.edu"], aliases: ["george mason", "gmu", "조지메이슨"] },
  { id: "ghent-korea", nameEn: "Ghent University Global Campus", nameKo: "겐트대학교 글로벌캠퍼스", city: "Incheon", cluster: "incheon", lat: 37.3758, lng: 126.6661, isPartner: false, emailDomains: ["ghent.ac.kr", "ugent.be"], aliases: ["ghent", "겐트"] },
  { id: "utah-asia", nameEn: "University of Utah Asia Campus", nameKo: "유타대학교 아시아캠퍼스", city: "Incheon", cluster: "incheon", lat: 37.3779, lng: 126.6659, isPartner: false, emailDomains: ["utah.edu"], aliases: ["utah", "유타대"] },
  // ── Expansion clusters (no listings yet, or only a few) ──────────
  { id: "yonsei", nameEn: "Yonsei University (Sinchon)", nameKo: "연세대학교 신촌캠퍼스", city: "Seoul", cluster: "sinchon", lat: 37.5658, lng: 126.9386, isPartner: false, emailDomains: ["yonsei.ac.kr"], aliases: ["yonsei", "연세대", "sinchon", "신촌"] },
  { id: "sogang", nameEn: "Sogang University", nameKo: "서강대학교", city: "Seoul", cluster: "sinchon", lat: 37.5509, lng: 126.941, isPartner: false, emailDomains: ["sogang.ac.kr"], aliases: ["sogang", "서강대"] },
  { id: "ewha", nameEn: "Ewha Womans University", nameKo: "이화여자대학교", city: "Seoul", cluster: "sinchon", lat: 37.5619, lng: 126.9468, isPartner: false, emailDomains: ["ewha.ac.kr", "ewhain.net"], aliases: ["ewha", "이화여대", "이대"] },
  { id: "korea-univ", nameEn: "Korea University (Anam)", nameKo: "고려대학교 안암캠퍼스", city: "Seoul", cluster: "anam", lat: 37.5894, lng: 127.0323, isPartner: false, emailDomains: ["korea.ac.kr"], aliases: ["korea university", "고려대", "고대", "anam", "안암"] },
  { id: "pnu", nameEn: "Pusan National University", nameKo: "부산대학교", city: "Busan", cluster: "busan", lat: 35.2332, lng: 129.079, isPartner: false, emailDomains: ["pusan.ac.kr"], aliases: ["pusan national", "pnu", "부산대"] },
];

/** Longest alias match wins ("yonsei international" beats "yonsei"). */
export function findUniversity(text: string, universities: University[] = SEED_UNIVERSITIES): University | null {
  const lower = text.toLowerCase();
  let best: { u: University; len: number } | null = null;
  for (const u of universities) {
    for (const alias of [u.nameEn, u.nameKo, ...u.aliases]) {
      const a = alias.toLowerCase();
      if (lower.includes(a) && (!best || a.length > best.len)) best = { u, len: a.length };
    }
  }
  return best?.u ?? null;
}

export function universityName(u: Pick<University, "nameEn" | "nameKo">, locale: string): string {
  return locale === "ko" ? u.nameKo : u.nameEn;
}

/** True when the e-mail's domain (or a subdomain of it) belongs to the university. */
export function emailMatchesUniversity(email: string, u: Pick<University, "emailDomains">): boolean {
  const domain = email.trim().toLowerCase().split("@")[1];
  if (!domain) return false;
  return u.emailDomains.some((d) => domain === d || domain.endsWith(`.${d}`));
}
