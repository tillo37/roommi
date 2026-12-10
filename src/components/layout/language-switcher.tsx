"use client";

import { Check, Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { setUiLocale } from "@/app/actions";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { UI_LOCALES } from "@/lib/domain/types";
import { LOCALE_NATIVE_NAMES } from "@/lib/locale-names";
import { cn } from "@/lib/utils";

/** Header control for the website language (UI only — chat language is set separately in Profile). */
export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations("common");
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
        aria-label={`${t("language")}: ${LOCALE_NATIVE_NAMES[locale as keyof typeof LOCALE_NATIVE_NAMES] ?? locale}`}
        disabled={pending}
      >
        <Globe className="size-5" aria-hidden />
        <span className="uppercase">{locale}</span>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-52 gap-0 p-1.5">
        <p className="px-2.5 pt-1 pb-2 text-xs font-semibold text-muted-foreground">{t("language")}</p>
        <ul aria-label={t("language")}>
          {UI_LOCALES.map((l) => {
            const selected = l === locale;
            return (
              <li key={l}>
                <button
                  type="button"
                  lang={l}
                  aria-pressed={selected}
                  onClick={() =>
                    startTransition(async () => {
                      setOpen(false);
                      if (!selected) await setUiLocale(l);
                    })
                  }
                  className={cn(
                    "flex h-11 w-full items-center justify-between rounded-lg px-2.5 text-left text-[15px] hover:bg-muted focus-visible:bg-muted focus-visible:outline-none",
                    selected && "font-semibold text-primary",
                  )}
                >
                  {LOCALE_NATIVE_NAMES[l]}
                  {selected && <Check className="size-4" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
