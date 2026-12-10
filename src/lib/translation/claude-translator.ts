import "server-only";
import { z } from "zod";
import { claudeJson } from "@/lib/ai/claude";
import type { Language } from "@/lib/domain/types";
import type { Translator } from "./translator";

const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English", ko: "Korean", uz: "Uzbek (Latin script)", ru: "Russian", zh: "Simplified Chinese", vi: "Vietnamese", mn: "Mongolian (Cyrillic script)", ja: "Japanese",
};

const SYSTEM = `You translate chat messages between foreign university students and Korean landlords.
Translate faithfully and naturally, keeping the tone (polite Korean 존댓말 when translating into Korean).
Keep numbers, dates, amounts and Korean rental terms accurate; you may add the English term in parentheses after 보증금/월세/관리비/전세 when translating into a non-Korean language.
Return only the translation.`;

export const claudeTranslator: Translator = {
  provider: "claude",
  cacheable: true,
  async translate(text, from, to) {
    const out = await claudeJson({
      system: SYSTEM,
      user: `From ${LANGUAGE_NAMES[from]} to ${LANGUAGE_NAMES[to]}:\n\n${text}`,
      schema: z.object({ translation: z.string() }),
      effort: "low",
      maxTokens: 2000,
    });
    return out.translation;
  },
};
