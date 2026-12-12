"use client";
import { resetDemo } from "@/app/account-actions";
import { useCompare } from "@/lib/compare-store";
import { useTranslations } from "next-intl";

export function DemoReset({ className }: { className: string }) {
  const { clear } = useCompare();
  const t = useTranslations("common");
  return (
    <form action={resetDemo} onSubmit={clear}>
      <button className={className}>{t("reset")}</button>
    </form>
  );
}
