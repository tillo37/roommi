"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { runDepositCommand } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { DepositCommand } from "@/lib/domain/deposit-machine";

type CommandType = DepositCommand["type"];

export function DepositActions({
  leaseId,
  commands,
  suggestedRefund,
}: {
  leaseId: string;
  commands: CommandType[];
  suggestedRefund: number;
}) {
  const t = useTranslations("lease");
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState(String(Math.round(suggestedRefund / 10_000)));
  if (!commands.length) return null;

  const refund = () => Number(amount) * 10_000;
  function run(type: CommandType) {
    const cmd =
      type === "dispute"
        ? { type, reason }
        : type === "confirm_refund" || type === "resolve_dispute"
          ? { type, refundAmount: refund() }
          : { type };
    startTransition(async () => {
      const res = await runDepositCommand(leaseId, cmd as Parameters<typeof runDepositCommand>[1]);
      if (res.ok) toast.success(t(`commands.${type}`));
      else toast.error(t(`errors.${res.error === "forbidden" ? "invalid_transition" : res.error}`));
    });
  }

  const needsAmount = commands.includes("confirm_refund") || commands.includes("resolve_dispute");
  return (
    <div className="space-y-3 border-t pt-4">
      {needsAmount && (
        <div className="space-y-1">
          <Label htmlFor="refund">{t("refundAmount")} (만원)</Label>
          <Input id="refund" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} className="h-11" />
        </div>
      )}
      {commands.includes("dispute") && (
        <div className="space-y-1">
          <Label htmlFor="reason">{t("disputeReason")}</Label>
          <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={1000} />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {commands.map((type) => (
          <Button
            key={type}
            variant={type === "dispute" ? "destructive" : "default"}
            className="h-auto min-h-11 flex-1 rounded-xl whitespace-normal"
            disabled={pending}
            onClick={() => run(type)}
          >
            {t(`commands.${type}`)}
          </Button>
        ))}
      </div>
    </div>
  );
}
