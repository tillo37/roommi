"use client";

import { Check, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useCompare } from "@/lib/compare-store";
import { cn } from "@/lib/utils";

export function CompareToggle({ listingId, className }: { listingId: string; className?: string }) {
  const t = useTranslations("listing");
  const { ids, toggle } = useCompare();
  const active = ids.includes(listingId);
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => {
        if (toggle(listingId) === "full") toast.info(t("compareFull"));
      }}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      {active ? <Check className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
      {active ? t("inCompare") : t("addToCompare")}
    </button>
  );
}
