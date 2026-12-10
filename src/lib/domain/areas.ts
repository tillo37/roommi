/** Neighbourhoods listings are grouped in (used for the landlord form and map centring). Data, not logic. */
export const AREAS = {
  inha: { label: "Michuhol-gu (Inha Univ.)", labelKo: "미추홀구 (인하대)", lat: 37.4489, lng: 126.6563, cluster: "incheon" },
  juan: { label: "Juan, Michuhol-gu", labelKo: "미추홀구 주안", lat: 37.4648, lng: 126.68, cluster: "incheon" },
  songdo: { label: "Songdo, Yeonsu-gu", labelKo: "연수구 송도동", lat: 37.3835, lng: 126.6563, cluster: "incheon" },
  yeonsu: { label: "Dongchun / Yeonsu-dong", labelKo: "연수구 동춘·연수동", lat: 37.41, lng: 126.678, cluster: "incheon" },
  sinchon: { label: "Sinchon, Seodaemun-gu", labelKo: "서대문구 신촌", lat: 37.5596, lng: 126.9426, cluster: "sinchon" },
} as const;
export type AreaKey = keyof typeof AREAS;
export const AREA_KEYS = Object.keys(AREAS) as AreaKey[];
