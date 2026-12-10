import type { UiLocale } from "@/lib/domain/types";

/** Each language written in itself, so people can find theirs whatever the current UI language. */
export const LOCALE_NATIVE_NAMES: Record<UiLocale, string> = {
  en: "English",
  ko: "한국어",
  vi: "Tiếng Việt",
  zh: "中文",
  uz: "Oʻzbekcha",
  mn: "Монгол",
  ru: "Русский",
};
