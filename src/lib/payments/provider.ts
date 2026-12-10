/**
 * Payment provider seam. The demo uses `MockPaymentProvider`; a real Korean PG
 * (e.g. Toss Payments: client widget → server `confirm` call) or Stripe implements the same interface.
 */
export interface ChargeRequest {
  amount: number; // KRW
  orderId: string;
  description: string;
  customerId: string;
}

export type ChargeResult =
  | { ok: true; providerRef: string; receiptNo: string; paidAt: string }
  | { ok: false; reason: "declined" | "provider_error" };

export interface RefundRequest {
  providerRef: string;
  amount: number;
  reason: string;
}

export interface PaymentProvider {
  readonly name: string;
  readonly isDemo: boolean;
  charge(req: ChargeRequest): Promise<ChargeResult>;
  refund(req: RefundRequest): Promise<{ ok: boolean; refundRef?: string }>;
}
