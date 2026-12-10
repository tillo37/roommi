/** Korean rental vocabulary, explained in plain English (and plain Korean for the KO UI). */

export const TERM_KEYS = [
  "deposit",
  "monthlyRent",
  "jeonse",
  "semiJeonse",
  "maintenanceFee",
  "oneRoom",
  "twoRoom",
  "officetel",
  "shareHouse",
  "hasuk",
  "semiBasement",
  "pyeong",
  "arc",
  "confirmedDate",
  "moveInReport",
  "brokerFee",
  "guarantor",
] as const;
export type TermKey = (typeof TERM_KEYS)[number];

export interface Term {
  ko: string;
  romanized: string;
  en: string;
  explainEn: string;
  explainKo: string;
}

export const TERMS: Record<TermKey, Term> = {
  deposit: {
    ko: "보증금", romanized: "bojeunggeum", en: "Deposit",
    explainEn: "A lump sum you pay before moving in. You get it back when you move out, minus any agreed deductions for damage or unpaid bills. A higher deposit usually means lower monthly rent.",
    explainKo: "입주 전 지불하고 퇴실 시 돌려받는 금액입니다.",
  },
  monthlyRent: {
    ko: "월세", romanized: "wolse", en: "Monthly rent",
    explainEn: "Rent you pay every month, usually by bank transfer on a fixed day. It does not include the maintenance fee (관리비).",
    explainKo: "매달 지불하는 임대료입니다.",
  },
  jeonse: {
    ko: "전세", romanized: "jeonse", en: "Jeonse (lump-sum lease)",
    explainEn: "A uniquely Korean lease: you pay a very large deposit (often 50–80% of the home's value) and no monthly rent. Risky if the landlord has large debts on the property (\"깡통전세\") — always check the registry (등기부등본) and consider deposit insurance.",
    explainKo: "큰 보증금을 맡기고 월세 없이 거주하는 계약입니다.",
  },
  semiJeonse: {
    ko: "반전세", romanized: "banjeonse", en: "Semi-jeonse",
    explainEn: "A mix of jeonse and monthly rent: a large deposit (often thousands of 만원) with a lower monthly rent. Same risks as jeonse — check the property register before paying.",
    explainKo: "보증금을 크게 내고 월세를 낮춘 계약입니다. 등기부등본을 꼭 확인하세요.",
  },
  maintenanceFee: {
    ko: "관리비", romanized: "gwanribi", en: "Maintenance fee",
    explainEn: "A monthly building fee paid on top of rent. Check what it covers — sometimes water, internet or cleaning are included; gas and electricity usually are not.",
    explainKo: "월세와 별도로 내는 건물 관리 비용입니다.",
  },
  oneRoom: {
    ko: "원룸", romanized: "wonrum", en: "One-room (studio)",
    explainEn: "A single room with a small kitchenette and private bathroom. The most common option for students and single workers.",
    explainKo: "방 하나에 주방과 욕실이 있는 구조입니다.",
  },
  twoRoom: {
    ko: "투룸", romanized: "turum", en: "Two-room",
    explainEn: "Two separate rooms (often a bedroom + living room) plus kitchen and bathroom.",
    explainKo: "방이 두 개인 구조입니다.",
  },
  officetel: {
    ko: "오피스텔", romanized: "opiseutel", en: "Officetel",
    explainEn: "A studio in a mixed office/residential building. Usually newer, with security and elevators, but maintenance fees tend to be higher.",
    explainKo: "업무·주거 겸용 건물의 원룸형 주거 공간입니다.",
  },
  shareHouse: {
    ko: "쉐어하우스", romanized: "swe-eohauseu", en: "Share house",
    explainEn: "A private bedroom in a house where the kitchen, living room and sometimes bathrooms are shared. Low deposit, flexible lease.",
    explainKo: "개인 방과 공용 공간을 함께 쓰는 주거 형태입니다.",
  },
  hasuk: {
    ko: "하숙", romanized: "hasuk", en: "Hasuk (boarding house)",
    explainEn: "A private room in a family home or boarding house with meals (usually breakfast and dinner) and bills included. Small deposit, flexible lease — popular with language-program and first-year students.",
    explainKo: "식사와 공과금이 포함된 하숙집 개인실입니다. 보증금이 적고 계약이 유연합니다.",
  },
  semiBasement: {
    ko: "반지하", romanized: "banjiha", en: "Semi-basement",
    explainEn: "A unit partly below street level. Cheaper, but often humid, dark and at risk of flooding in heavy summer rain.",
    explainKo: "일부가 지하에 있는 주거 공간입니다. 습기·침수에 유의하세요.",
  },
  pyeong: {
    ko: "평", romanized: "pyeong", en: "Pyeong (area unit)",
    explainEn: "Traditional Korean area unit. 1 평 ≈ 3.3 m². A typical one-room is 5–7 평.",
    explainKo: "1평은 약 3.3㎡입니다.",
  },
  arc: {
    ko: "외국인등록증", romanized: "oegugin deungnokjeung", en: "ARC (Alien Registration Card)",
    explainEn: "The residence card (Residence Card / 외국인등록증) students staying 90+ days receive. You register within 90 days of arrival and must report every address change. Most landlords on Roommi accept a passport and admission letter until your ARC is issued.",
    explainKo: "90일 이상 체류하는 외국인의 등록증입니다.",
  },
  confirmedDate: {
    ko: "확정일자", romanized: "hwakjeong ilja", en: "Fixed date stamp",
    explainEn: "An official date stamp on your lease (from the community centre or online). Together with 전입신고 it protects your deposit priority if the home is auctioned.",
    explainKo: "임대차계약서에 받는 확정일자로 보증금 우선변제권을 확보합니다.",
  },
  moveInReport: {
    ko: "전입신고", romanized: "jeonip singo", en: "Move-in registration",
    explainEn: "Registering your new address within 14 days of moving in. For foreigners this is done as an address change on your ARC. It's key to protecting your deposit.",
    explainKo: "이사 후 14일 이내 주소 이전 신고입니다.",
  },
  brokerFee: {
    ko: "중개수수료", romanized: "junggae susuryo", en: "Broker fee",
    explainEn: "The fee a real-estate agency (부동산) charges. Renting directly from the landlord on Roommi means no broker fee.",
    explainKo: "부동산 중개 수수료입니다. 직거래 시 발생하지 않습니다.",
  },
  guarantor: {
    ko: "보증인", romanized: "bojeungin", en: "Guarantor",
    explainEn: "A person (often Korean) who promises to pay if you don't. Many foreigners can't find one — look for \"No guarantor needed\".",
    explainKo: "임차인의 채무를 보증하는 사람입니다.",
  },
};

export const ROOM_TYPE_TERM: Record<string, TermKey> = {
  one_room: "oneRoom",
  two_room: "twoRoom",
  officetel: "officetel",
  share_house: "shareHouse",
  hasuk: "hasuk",
};

/** Find term keys mentioned in free text (Korean or English) — used by the assistant fallback. */
export function findTermsInText(text: string): TermKey[] {
  const lower = text.toLowerCase();
  return TERM_KEYS.filter((key) => {
    const t = TERMS[key];
    return lower.includes(t.ko) || lower.includes(t.romanized.toLowerCase()) || lower.includes(t.en.toLowerCase());
  });
}
