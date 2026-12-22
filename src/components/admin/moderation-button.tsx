"use client";

import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { toast } from "sonner";
import { suspendListing, verifyLandlord } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";

/** `on` is the current state: the listing is hidden, or the landlord is verified. */
export function ModerationButton({ kind, id, on, name }: { kind: "listing" | "landlord"; id: string; on: boolean; name: string }) {
  const t = useTranslations();
  const [pending, startTransition] = useTransition();
  const copy =
    kind === "listing"
      ? { label: on ? t("admin.restore") : t("admin.hide"), done: on ? t("admin.restoredToast") : t("admin.hiddenToast") }
      : { label: on ? t("admin.unverify") : t("admin.verify"), done: on ? t("admin.unverifiedToast") : t("admin.verifiedToast") };
  const removes = kind === "listing" ? !on : on;
  return (
    <Button
      variant={removes ? "outline" : "default"}
      size="sm"
      className="h-9 shrink-0 px-3"
      disabled={pending}
      aria-label={`${copy.label}: ${name}`}
      onClick={() =>
        startTransition(async () => {
          const { ok } = await (kind === "listing" ? suspendListing : verifyLandlord)(id, !on);
          if (ok) toast.success(copy.done);
          else toast.error(t("common.error"));
        })
      }
    >
      {copy.label}
    </Button>
  );
}
