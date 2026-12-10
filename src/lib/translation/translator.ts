import type { Language, TranslationProvider } from "@/lib/domain/types";

/** Anything that can turn text from one language into another (Claude, DeepL, Papago, …). */
export interface Translator {
  readonly provider: TranslationProvider;
  /** Whether results should be cached. Demo output is not a real translation, so it isn't. */
  readonly cacheable: boolean;
  translate(text: string, from: Language, to: Language): Promise<string>;
}

/** Used when no API key is configured: shows the original text, clearly labelled in the UI. */
export const demoTranslator: Translator = {
  provider: "demo",
  cacheable: false,
  async translate(text) {
    return text;
  },
};
