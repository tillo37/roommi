import type { PaymentProvider } from "./provider";

/** Simulated payments: always succeeds, generates receipt numbers, moves no money. */
export class MockPaymentProvider implements PaymentProvider {
  readonly name = "mock";
  readonly isDemo = true;

  async charge(req: Parameters<PaymentProvider["charge"]>[0]) {
    if (req.amount <= 0) return { ok: false as const, reason: "declined" as const };
    const now = new Date();
    const stamp = now.toISOString().slice(0, 10).replaceAll("-", "");
    return {
      ok: true as const,
      providerRef: `mock_${req.orderId}_${now.getTime().toString(36)}`,
      receiptNo: `DEMO-${stamp}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      paidAt: now.toISOString(),
    };
  }

  async refund(req: Parameters<PaymentProvider["refund"]>[0]) {
    return { ok: true, refundRef: `mock_refund_${req.providerRef}` };
  }
}
