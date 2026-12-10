import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const claudeJson = vi.fn();
let configured = true;
vi.mock("@/lib/ai/claude", async () => {
  class ClaudeUnavailableError extends Error {
    constructor(readonly reason: string) {
      super(reason);
    }
  }
  return {
    ClaudeUnavailableError,
    isClaudeConfigured: () => configured,
    claudeJson: (opts: unknown) => claudeJson(opts),
  };
});

const { runAssistant } = await import("./service");
const { ClaudeUnavailableError } = await import("@/lib/ai/claude");
const { createMockRepository } = await import("@/lib/data/mock/mock-repository");
const { EMPTY_PREFERENCES } = await import("./schema");

const base = { previous: null, editedPreferences: null, today: "2026-12-10" };

describe("runAssistant (Claude layer)", () => {
  beforeEach(() => {
    claudeJson.mockReset();
    configured = true;
  });

  it("uses Claude's preferences and attaches its explanations", async () => {
    claudeJson
      .mockResolvedValueOnce({ ...EMPTY_PREFERENCES, maxMonthlyRent: 600_000, anchor: { anchorId: "inha", name: "Inha University" } })
      .mockImplementationOnce(async (opts: { user: string }) => {
        const { shortlist } = JSON.parse(opts.user) as { shortlist: Array<{ id: string }> };
        return { reply: "Here are good options.", items: shortlist.map((l) => ({ listingId: l.id, fits: ["Close to Inha"], watchOuts: [] })) };
      });
    const out = await runAssistant(createMockRepository(), { ...base, message: "near Inha under 60만" });
    expect(out.mode).toBe("claude");
    expect(out.fallbackReason).toBeNull();
    expect(out.reply).toBe("Here are good options.");
    expect(out.results.length).toBeGreaterThan(0);
    expect(out.results[0].aiFits).toEqual(["Close to Inha"]);
  });

  it("falls back to rules and reports why when Claude fails", async () => {
    claudeJson.mockRejectedValue(new ClaudeUnavailableError("invalid_key"));
    const out = await runAssistant(createMockRepository(), { ...base, message: "near Inha, 월세 50만, 보증금 500만" });
    expect(out.mode).toBe("rules");
    expect(out.fallbackReason).toBe("invalid_key");
    expect(out.preferences.maxMonthlyRent).toBe(500_000);
    expect(out.results.length).toBeGreaterThan(0);
  });

  it("reports no_key without calling Claude when unconfigured", async () => {
    configured = false;
    const out = await runAssistant(createMockRepository(), { ...base, message: "원룸 near Yonsei" });
    expect(out.fallbackReason).toBe("no_key");
    expect(claudeJson).not.toHaveBeenCalled();
  });

  it("sends recent conversation so follow-ups keep context", async () => {
    claudeJson.mockResolvedValueOnce({ ...EMPTY_PREFERENCES, maxMonthlyRent: 400_000 }).mockResolvedValueOnce({ reply: "ok", items: [] });
    const history = [
      { role: "user" as const, text: "near Inha under 50만" },
      { role: "assistant" as const, text: "Found 4 homes." },
    ];
    await runAssistant(createMockRepository(), { ...base, message: "cheaper ones?", history });
    const sent = JSON.parse((claudeJson.mock.calls[0][0] as { user: string }).user) as { recentConversation: unknown };
    expect(sent.recentConversation).toEqual(history);
  });
});
