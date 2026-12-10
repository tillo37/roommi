"use client";

import { CreditCard } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { toast } from "sonner";
import { payRent } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function PayButton({ leaseId, paymentId }: { leaseId: string; paymentId: string }) {
  const t = useTranslations("lease");
  const [pending, startTransition] = useTransition();
  return (
    <Button
      className="h-10 rounded-xl px-4"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await payRent(leaseId, paymentId);
          if (res.ok && res.receiptNo) toast.success(t("receipt", { no: res.receiptNo }));
          else toast.error(t("errors.invalid_transition"));
        })
      }
    >
      <CreditCard aria-hidden />
      {pending ? t("paying") : t("payNow")}
    </Button>
  );
}
