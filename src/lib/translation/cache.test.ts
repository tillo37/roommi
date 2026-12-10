import { describe, expect, it, vi } from "vitest";
import type { Language, Message, MessageTranslation } from "@/lib/domain/types";
import { getOrTranslate, type TranslationStore } from "./cache";
import { demoTranslator, type Translator } from "./translator";

function memoryStore(): TranslationStore & { rows: Map<string, MessageTranslation> } {
  const rows = new Map<string, MessageTranslation>();
  return {
    rows,
    async getTranslation(id: string, lang: Language) {
      return rows.get(`${id}:${lang}`) ?? null;
    },
    async saveTranslation(t: MessageTranslation) {
      rows.set(`${t.messageId}:${t.targetLanguage}`, t);
    },
  };
}

function fakeTranslator(): Translator & { calls: ReturnType<typeof vi.fn> } {
  const calls = vi.fn(async (text: string, _from: Language, to: Language) => `[${to}] ${text}`);
  return { provider: "claude", cacheable: true, translate: calls, calls };
}

const msg = (over: Partial<Message> = {}): Message => ({
  id: "m1", conversationId: "c1", senderId: "u1", originalText: "안녕하세요", originalLanguage: "ko",
  createdAt: "2026-12-10T00:00:00.000Z", ...over,
});

describe("getOrTranslate", () => {
  it("translates a message once per target language and then serves the cache", async () => {
    const store = memoryStore();
    const tr = fakeTranslator();
    const first = await getOrTranslate(store, tr, msg(), "en");
    const second = await getOrTranslate(store, tr, msg(), "en");
    expect(first?.translatedText).toBe("[en] 안녕하세요");
    expect(second).toEqual(first);
    expect(tr.calls).toHaveBeenCalledTimes(1);

    await getOrTranslate(store, tr, msg(), "uz");
    expect(tr.calls).toHaveBeenCalledTimes(2);
    expect(store.rows.size).toBe(2);
  });

  it("deduplicates concurrent requests for the same message and language", async () => {
    const store = memoryStore();
    const tr = fakeTranslator();
    await Promise.all([1, 2, 3].map(() => getOrTranslate(store, tr, msg(), "ru")));
    expect(tr.calls).toHaveBeenCalledTimes(1);
  });

  it("skips translation when the reader's language is the original", async () => {
    const tr = fakeTranslator();
    expect(await getOrTranslate(memoryStore(), tr, msg(), "ko")).toBeNull();
    expect(tr.calls).not.toHaveBeenCalled();
  });

  it("uses curated text for quick-reply templates without calling the translator", async () => {
    const tr = fakeTranslator();
    const out = await getOrTranslate(memoryStore(), tr, msg({ templateId: "rent_date", originalText: "x" }), "en");
    expect(out?.provider).toBe("template");
    expect(out?.translatedText).toMatch(/rent payment date/);
    expect(tr.calls).not.toHaveBeenCalled();
  });

  it("does not cache demo output, so a real translator can fill it later", async () => {
    const store = memoryStore();
    const out = await getOrTranslate(store, demoTranslator, msg(), "en");
    expect(out?.provider).toBe("demo");
    expect(store.rows.size).toBe(0);
  });
});
