import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import ko from "@/messages/ko.json";
import mn from "@/messages/mn.json";
import ru from "@/messages/ru.json";
import uz from "@/messages/uz.json";
import vi from "@/messages/vi.json";
import zh from "@/messages/zh.json";
import { UI_LOCALES } from "@/lib/domain/types";

function keys(obj: unknown, prefix = ""): string[] {
  if (typeof obj !== "object" || obj === null) return [prefix];
  return Object.entries(obj).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

const BUNDLES: Record<string, unknown> = { en, ko, zh, vi, ru, uz, mn };

describe("i18n messages", () => {
  it("has a message bundle for every UI locale", () => {
    expect(Object.keys(BUNDLES).sort()).toEqual([...UI_LOCALES].sort());
  });

  it.each(UI_LOCALES.filter((locale) => locale !== "en"))("%s has exactly the same keys as English", (locale) => {
    expect(keys(BUNDLES[locale]).sort()).toEqual(keys(en).sort());
  });

  it.each(UI_LOCALES.filter((locale) => locale !== "en"))("%s keeps every {placeholder} used in English", (locale) => {
    const placeholders = (s: string) =>
      [...s.matchAll(/\{(\w+)\s*[,}]/g)]
        .map((m) => m[1])
        .filter((p, i, a) => a.indexOf(p) === i)
        .sort();
    const get = (obj: unknown, path: string) => path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], obj);
    for (const key of keys(en)) {
      const source = get(en, key);
      const target = get(BUNDLES[locale], key);
      if (typeof source === "string" && typeof target === "string") {
        expect(placeholders(target), `${locale}:${key}`).toEqual(placeholders(source));
      }
    }
  });
});
