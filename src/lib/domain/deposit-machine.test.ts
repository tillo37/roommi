import { describe, expect, it } from "vitest";
import { applyDepositCommand, availableCommands, type DepositCommand } from "./deposit-machine";
import type { Deposit, MoveOutReport } from "./types";

const ctx = { actorId: "t-1", now: "2026-12-10T00:00:00.000Z", eventId: "e-1" };
const deposit = (status: Deposit["status"]): Deposit => ({
  id: "d", leaseId: "l", amount: 5_000_000, status, refundAmount: null, events: [],
});
const report = (tenant: boolean, landlord: boolean, deduction = 0): MoveOutReport => ({
  leaseId: "l", items: [], photoUrls: [], proposedDeduction: deduction, updatedAt: ctx.now,
  tenantConfirmedAt: tenant ? ctx.now : null, landlordConfirmedAt: landlord ? ctx.now : null,
});
function run(d: Deposit, ...cmds: DepositCommand[]): Deposit {
  return cmds.reduce((acc, cmd) => {
    const r = applyDepositCommand(acc, cmd, ctx);
    if (!r.ok) throw new Error(r.error);
    return r.deposit;
  }, d);
}

describe("deposit state machine", () => {
  it("follows the happy path pending → held → released → refund_requested → refunded", () => {
    const d = run(
      deposit("pending"),
      { type: "fund" },
      { type: "release_on_move_in" },
      { type: "request_refund", moveOut: report(true, true, 200_000) },
      { type: "confirm_refund" },
    );
    expect(d.status).toBe("refunded");
    expect(d.refundAmount).toBe(4_800_000);
    expect(d.events.map((e) => e.to)).toEqual(["held", "released_to_landlord", "refund_requested", "refunded"]);
  });

  it("refuses a refund until both sides confirm the move-out report", () => {
    const r = applyDepositCommand(deposit("held"), { type: "request_refund", moveOut: report(true, false) }, ctx);
    expect(r).toEqual({ ok: false, error: "move_out_not_confirmed" });
    expect(applyDepositCommand(deposit("held"), { type: "request_refund", moveOut: null }, ctx).ok).toBe(false);
  });

  it("rejects invalid transitions", () => {
    expect(applyDepositCommand(deposit("pending"), { type: "release_on_move_in" }, ctx)).toEqual({ ok: false, error: "invalid_transition" });
    expect(applyDepositCommand(deposit("refunded"), { type: "dispute", reason: "x" }, ctx).ok).toBe(false);
  });

  it("supports a dispute with evidence, resolved with a partial refund", () => {
    const d = run(
      deposit("held"),
      { type: "request_refund", moveOut: report(true, true) },
      { type: "dispute", reason: "Wall damage was there at move-in", evidenceUrls: ["/photo.jpg"] },
      { type: "resolve_dispute", refundAmount: 4_500_000, note: "Split cost" },
    );
    expect(d.status).toBe("refunded");
    expect(d.refundAmount).toBe(4_500_000);
    expect(d.events[1].evidenceUrls).toEqual(["/photo.jpg"]);
  });

  it("validates dispute reasons and refund amounts", () => {
    const requested = run(deposit("held"), { type: "request_refund", moveOut: report(true, true) });
    expect(applyDepositCommand(requested, { type: "dispute", reason: "  " }, ctx)).toEqual({ ok: false, error: "reason_required" });
    expect(applyDepositCommand(requested, { type: "confirm_refund", refundAmount: 9_000_000 }, ctx)).toEqual({
      ok: false,
      error: "refund_exceeds_deposit",
    });
  });

  it("lists the commands available from each state", () => {
    expect(availableCommands("pending")).toEqual(["fund"]);
    expect(availableCommands("held")).toEqual(["release_on_move_in", "request_refund"]);
    expect(availableCommands("refund_requested")).toEqual(["confirm_refund", "dispute"]);
    expect(availableCommands("refunded")).toEqual([]);
  });
});
