"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function ThemeSelect() {
  const { theme, setTheme } = useTheme();
  const t = useTranslations("profile");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const options = [
    { value: "light", label: t("light"), icon: Sun },
    { value: "dark", label: t("dark"), icon: Moon },
    { value: "system", label: t("system"), icon: Monitor },
  ];
  return (
    <div role="radiogroup" aria-label={t("theme")} className="grid grid-cols-3 gap-2">
      {options.map(({ value, label, icon: Icon }) => {
        const on = mounted && theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => setTheme(value)}
            className={cn("flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-medium", on ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted")}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </button>
        );
      })}
    </div>
  );
}
