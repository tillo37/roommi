import type { Language, Message, MessageTranslation } from "@/lib/domain/types";
import { QUICK_REPLIES } from "./templates";
import type { Translator } from "./translator";

export interface TranslationStore {
  getTranslation(messageId: string, target: Language): Promise<MessageTranslation | null>;
  saveTranslation(t: MessageTranslation): Promise<void>;
}

/** Concurrent requests for the same (message, language) share one translation call. */
const inFlight = new Map<string, Promise<MessageTranslation>>();

/**
 * Returns the message in `target` language, translating at most once per (message, language):
 * cached row → curated template → translator (result saved). Returns null when no translation
 * is needed (reader's language is the original).
 */
export async function getOrTranslate(
  store: TranslationStore,
  translator: Translator,
  message: Message,
  target: Language,
  now: () => string = () => new Date().toISOString(),
): Promise<MessageTranslation | null> {
  if (message.originalLanguage === target) return null;

  const cached = await store.getTranslation(message.id, target);
  if (cached) return cached;

  const key = `${message.id}:${target}`;
  const pending = inFlight.get(key);
  if (pending) return pending;

  const work = (async (): Promise<MessageTranslation> => {
    if (message.templateId) {
      const row: MessageTranslation = {
        messageId: message.id, targetLanguage: target,
        translatedText: QUICK_REPLIES[message.templateId][target], provider: "template", createdAt: now(),
      };
      await store.saveTranslation(row);
      return row;
    }
    const translatedText = await translator.translate(message.originalText, message.originalLanguage, target);
    const row: MessageTranslation = {
      messageId: message.id, targetLanguage: target, translatedText, provider: translator.provider, createdAt: now(),
    };
    if (translator.cacheable) await store.saveTranslation(row);
    return row;
  })();

  inFlight.set(key, work);
  try {
    return await work;
  } finally {
    inFlight.delete(key);
  }
}
