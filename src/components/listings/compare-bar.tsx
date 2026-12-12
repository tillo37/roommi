"use client";

import { Columns3, X } from "lucide-react";
import { SearchLink as Link } from "@/components/listings/search-link";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { useCompare } from "@/lib/compare-store";
import { cn } from "@/lib/utils";

/** Floating bar above the bottom nav once at least one home is picked for comparison. */
export function CompareBar() {
  const t = useTranslations("explore");
  const { ids, clear } = useCompare();
  if (!ids.length) return null;
  return (
    <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 px-4 md:bottom-6">
      <div className="mx-auto flex max-w-md items-center gap-2 rounded-2xl border bg-card/95 p-2 pl-4 shadow-lg backdrop-blur">
        <Columns3 className="size-5 text-primary" aria-hidden />
        <p className="flex-1 text-sm font-medium" aria-live="polite">
          {t("compareSelected", { count: ids.length })}
        </p>
        <button
          type="button"
          onClick={clear}
          className="grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-muted"
          aria-label={t("clear")}
        >
          <X className="size-4" aria-hidden />
        </button>
        <Link
          href={`/compare?ids=${ids.join(",")}`}
          aria-disabled={ids.length < 2}
          className={cn(buttonVariants(), "h-10 rounded-xl px-4", ids.length < 2 && "pointer-events-none opacity-50")}
        >
          {t("compareNow")}
        </Link>
      </div>
    </div>
  );
}
