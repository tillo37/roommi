"use client";

import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { termExplain, termName } from "@/lib/domain/terms-i18n";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TERMS, type TermKey } from "@/lib/domain/terms";
import { cn } from "@/lib/utils";

/**
 * A Korean rental term with a tap-to-open explanation (popover, not hover tooltip,
 * so it works on phones). Renders the children, or the Korean term by default.
 */
export function Term({ k, children, className }: { k: TermKey; children?: ReactNode; className?: string }) {
  const term = TERMS[k];
  const locale = useLocale();
  const t = useTranslations("terms");
  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          "cursor-help rounded-sm underline decoration-muted-foreground/60 decoration-dotted underline-offset-4 outline-none hover:decoration-primary focus-visible:ring-2 focus-visible:ring-ring",
          className,
        )}
      >
        {children ?? term.ko}
        {/* Accessible name keeps the visible text first (WCAG 2.5.3), then the English hint. */}
        <span className="sr-only"> ({t("learnMore", { term: termName(k, locale) })})</span>
      </PopoverTrigger>
      <PopoverContent className="w-80 gap-1.5 p-4" side="top">
        <p className="text-base font-semibold">
          {term.ko} <span className="font-normal text-muted-foreground">· {termName(k, locale)}</span>
        </p>
        <p className="text-xs text-muted-foreground italic">{term.romanized}</p>
        <p className="leading-relaxed">{termExplain(k, locale)}</p>
      </PopoverContent>
    </Popover>
  );
}
