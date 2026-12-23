import { expect, it } from "vitest";
import { dateText } from "./date-text";

// Thursday 24 December 2026, 06:08 in Seoul.
const at = new Date("2026-12-23T21:08:00Z");
const slot = { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" } as const;

it("writes times and dates in Korean, Uzbek and Mongolian without help from the browser", () => {
  expect(dateText("ko", at, slot)).toBe("12월 24일 (목) 오전 6:08");
  expect(dateText("uz", at, slot)).toBe("Pay, 24-dek, 6:08");
  expect(dateText("mn", at, slot)).toBe("12-р сарын 24. Пү 6:08");
  const day = { year: "numeric", month: "short", day: "numeric" } as const;
  expect(dateText("uz", at, day)).toBe("24-dek, 2026");
  expect(dateText("mn", at, day)).toBe("2026 оны 12-р сарын 24");
  expect(dateText("en", at, day)).toBe("Dec 24, 2026");
  expect(dateText("mn", at, { year: "numeric", month: "long" })).toBe("2026 оны 12-р сар");
  expect(dateText("uz", at, { hour: "numeric", minute: "2-digit" })).toBe("6:08");
});
