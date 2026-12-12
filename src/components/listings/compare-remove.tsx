"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { searchLink } from "@/lib/explore-params";
import { useSearchParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCompare } from "@/lib/compare-store";

export function CompareRemove({ listingId, remaining }: { listingId: string; remaining: string[] }) {
  const t = useTranslations("compare");
  const { ids, toggle } = useCompare();
  const router = useRouter();
  const sp = useSearchParams();
  return (
    <button
      type="button"
      onClick={() => {
        if (ids.includes(listingId)) toggle(listingId);
        router.replace(searchLink(remaining.length ? `/compare?ids=${remaining.join(",")}` : "/compare", Object.fromEntries(sp)));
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
  const sp = useSearchParams();
  useEffect(() => {
    if (!sp.has("ids") && ids.length) router.replace(searchLink(`/compare?ids=${ids.join(",")}`, Object.fromEntries(sp)));
  }, [ids, sp, router]);
  return null;
}
