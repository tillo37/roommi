import "server-only";
import { MockPaymentProvider } from "./mock-provider";
import type { PaymentProvider } from "./provider";

/** TODO(payments): return a Toss Payments / Stripe provider when PAYMENT_PROVIDER is set. */
export function getPaymentProvider(): PaymentProvider {
  return new MockPaymentProvider();
}

export type { PaymentProvider, ChargeRequest, ChargeResult } from "./provider";
