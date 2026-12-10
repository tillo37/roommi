import { describe, expect, it } from "vitest";
import { extractPreferencesByRules, findMoney } from "./extract-rules";

const TODAY = "2026-12-10";

describe("findMoney", () => {
  it("parses 만, 억 and won formats", () => {
    expect(findMoney("500만").map((m) => m.krw)).toEqual([5_000_000]);
    expect(findMoney("1억 5000만").map((m) => m.krw)).toEqual([150_000_000]);
    expect(findMoney("₩450,000 or 5M won").map((m) => m.krw)).toEqual([450_000, 5_000_000]);
  });
});

describe("extractPreferencesByRules", () => {
  it("extracts the brief's example sentence", () => {
    const p = extractPreferencesByRules(
      "I study at Inha University, budget 500만 deposit and 45만 monthly, I want sunlight and no 반지하, moving in March.",
      TODAY,
    );
    expect(p.maxDeposit).toBe(5_000_000);
    expect(p.maxMonthlyRent).toBe(450_000);
    expect(p.anchor?.anchorId).toBe("inha");
    expect(p.mustHaves).toContain("sunlight");
    expect(p.dealBreakers).toContain("semi_basement");
    expect(p.moveInDate).toBe("2027-03-01");
    expect(p.question).toBeNull();
  });

  it("understands Korean phrasing and keyword-labelled amounts", () => {
    const p = extractPreferencesByRules("연세대 근처 원룸, 월세 60만 보증금 1000만, 반지하 싫어요, 풀옵션", TODAY);
    expect(p.maxMonthlyRent).toBe(600_000);
    expect(p.maxDeposit).toBe(10_000_000);
    expect(p.anchor?.anchorId).toBe("yonsei");
    expect(p.roomTypes).toEqual(["one_room"]);
    expect(p.dealBreakers).toContain("semi_basement");
    expect(p.mustHaves).toContain("furnished");
  });

  it("detects lease length, sharing and guarantor needs", () => {
    const p = extractPreferencesByRules("Room near Inha for 6 months with a roommate, I have no guarantor", TODAY);
    expect(p.leaseMonths).toBe(6);
    expect(p.anchor?.anchorId).toBe("inha");
    expect(p.flags).toEqual(expect.arrayContaining(["noGuarantorNeeded", "goodForSharing"]));
  });

  it("does not treat a plain mention of semi-basement as a deal-breaker", () => {
    const p = extractPreferencesByRules("A semi-basement is fine if it is cheap", TODAY);
    expect(p.dealBreakers).not.toContain("semi_basement");
  });

  it("recognises concept questions", () => {
    const p = extractPreferencesByRules("What is the difference between 전세 and 월세?", TODAY);
    expect(p.question).not.toBeNull();
  });

  it("rolls a past month into next year and reads 11월 correctly", () => {
    expect(extractPreferencesByRules("moving in November", TODAY).moveInDate).toBe("2027-11-01");
    expect(extractPreferencesByRules("11월 입주", TODAY).moveInDate).toBe("2027-11-01");
    expect(extractPreferencesByRules("입주는 12월", TODAY).moveInDate).toBe("2026-12-01");
  });
});
