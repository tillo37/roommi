"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCompare } from "@/lib/compare-store";

export function CompareRemove({ listingId, remaining }: { listingId: string; remaining: string[] }) {
  const t = useTranslations("compare");
  const { ids, toggle } = useCompare();
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        if (ids.includes(listingId)) toggle(listingId);
        router.replace(remaining.length ? `/compare?ids=${remaining.join(",")}` : "/compare");
      }}
      className="grid size-8 place-items-center rounded-full bg-background/90 text-muted-foreground shadow hover:text-foreground"
      aria-label={t("remove")}
    >
      <X className="size-4" aria-hidden />
    </button>
  );
}

/** When /compare is opened without ids, fall back to this device's saved selection. */
export function CompareFromStore() {
  const { ids } = useCompare();
  const router = useRouter();
  if (ids.length >= 1) {
    queueMicrotask(() => router.replace(`/compare?ids=${ids.join(",")}`));
  }
  return null;
}
