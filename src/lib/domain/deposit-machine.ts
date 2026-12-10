import type { Deposit, DepositEvent, DepositStatus, MoveOutReport } from "./types";

/**
 * Deposit escrow state machine (SIMULATED — no money moves in this version).
 *
 *   pending ──fund──▶ held ──release_on_move_in──▶ released_to_landlord
 *                       │                                  │
 *                       └──────request_refund (move-out)───┴──▶ refund_requested
 *                                                                  │        │
 *                                                       confirm_refund   dispute
 *                                                                  ▼        ▼
 *                                                              refunded  disputed ──resolve──▶ refunded
 *
 * `request_refund` is guarded: both tenant and landlord must have confirmed the move-out report.
 *
 * TODO(legal): a real escrow (platform holding tenant funds) is regulated in Korea
 * (전자금융거래법 / 에스크로 registration). Check licensing before going live.
 */
export type DepositCommand =
  | { type: "fund" }
  | { type: "release_on_move_in" }
  | { type: "request_refund"; moveOut: MoveOutReport | null }
  | { type: "confirm_refund"; refundAmount?: number }
  | { type: "dispute"; reason: string; evidenceUrls?: string[] }
  | { type: "resolve_dispute"; refundAmount: number; note?: string };

export type TransitionResult =
  | { ok: true; deposit: Deposit; event: DepositEvent }
  | { ok: false; error: DepositError };

export type DepositError =
  | "invalid_transition"
  | "move_out_not_confirmed"
  | "refund_exceeds_deposit"
  | "reason_required";

const ALLOWED: Record<DepositCommand["type"], { from: DepositStatus[]; to: DepositStatus }> = {
  fund: { from: ["pending"], to: "held" },
  release_on_move_in: { from: ["held"], to: "released_to_landlord" },
  request_refund: { from: ["held", "released_to_landlord"], to: "refund_requested" },
  confirm_refund: { from: ["refund_requested"], to: "refunded" },
  dispute: { from: ["refund_requested"], to: "disputed" },
  resolve_dispute: { from: ["disputed"], to: "refunded" },
};

/** Which side of the lease may issue each command. */
export const DEPOSIT_ACTORS: Record<DepositCommand["type"], ReadonlyArray<"tenant" | "landlord">> = {
  fund: ["tenant"],
  release_on_move_in: ["tenant"],
  request_refund: ["tenant", "landlord"],
  confirm_refund: ["landlord"],
  dispute: ["tenant", "landlord"],
  resolve_dispute: ["tenant", "landlord"],
};

export function canApply(status: DepositStatus, type: DepositCommand["type"]): boolean {
  return ALLOWED[type].from.includes(status);
}

/** Commands available from a status — the UI renders exactly these as buttons. */
export function availableCommands(status: DepositStatus): DepositCommand["type"][] {
  return (Object.keys(ALLOWED) as DepositCommand["type"][]).filter((t) => canApply(status, t));
}

export function isMoveOutFullyConfirmed(report: MoveOutReport | null): boolean {
  return Boolean(report?.tenantConfirmedAt && report.landlordConfirmedAt);
}

export function applyDepositCommand(
  deposit: Deposit,
  command: DepositCommand,
  ctx: { actorId: string; now: string; eventId: string },
): TransitionResult {
  const rule = ALLOWED[command.type];
  if (!rule.from.includes(deposit.status)) return { ok: false, error: "invalid_transition" };

  let refundAmount = deposit.refundAmount;
  let note: string | undefined;
  let evidenceUrls: string[] | undefined;

  switch (command.type) {
    case "request_refund":
      if (!isMoveOutFullyConfirmed(command.moveOut)) return { ok: false, error: "move_out_not_confirmed" };
      refundAmount = Math.max(0, deposit.amount - (command.moveOut?.proposedDeduction ?? 0));
      note = `Proposed refund ${refundAmount}`;
      break;
    case "confirm_refund": {
      const amount = command.refundAmount ?? refundAmount ?? deposit.amount;
      if (amount > deposit.amount) return { ok: false, error: "refund_exceeds_deposit" };
      refundAmount = amount;
      break;
    }
    case "dispute":
      if (!command.reason.trim()) return { ok: false, error: "reason_required" };
      note = command.reason.trim();
      evidenceUrls = command.evidenceUrls;
      break;
    case "resolve_dispute":
      if (command.refundAmount > deposit.amount || command.refundAmount < 0) {
        return { ok: false, error: "refund_exceeds_deposit" };
      }
      refundAmount = command.refundAmount;
      note = command.note;
      break;
    default:
      break;
  }

  const event: DepositEvent = {
    id: ctx.eventId,
    at: ctx.now,
    actorId: ctx.actorId,
    from: deposit.status,
    to: rule.to,
    ...(note ? { note } : {}),
    ...(evidenceUrls?.length ? { evidenceUrls } : {}),
  };

  return {
    ok: true,
    event,
    deposit: { ...deposit, status: rule.to, refundAmount, events: [...deposit.events, event] },
  };
}
