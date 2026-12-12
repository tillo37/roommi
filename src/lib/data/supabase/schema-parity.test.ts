import { describe, expect, it } from "vitest";
import { DEPOSIT_STATUSES, LANGUAGES, QUICK_REPLY_TEMPLATES, ROOM_TYPES } from "@/lib/domain/types";
import type { TermType } from "@/lib/domain/lease-request";
import type { Enums } from "./database.types";

// Compile-time: the domain unions and the DB enums must be identical.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const checks: [
  Same<Enums<"academic_term">, TermType>,
  Same<Enums<"language_code">, (typeof LANGUAGES)[number]>,
  Same<Enums<"room_type">, (typeof ROOM_TYPES)[number]>,
  Same<Enums<"deposit_status">, (typeof DEPOSIT_STATUSES)[number]>,
  Same<Enums<"quick_reply_template">, (typeof QUICK_REPLY_TEMPLATES)[number]>,
] = [true, true, true, true, true];

describe("database types", () => {
  it("mirror the domain enums", () => {
    expect(checks.every(Boolean)).toBe(true);
  });
});
