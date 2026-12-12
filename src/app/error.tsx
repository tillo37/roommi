"use client";
import { useTranslations } from "next-intl";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations("common");
  return (
    <main role="alert" className="p-12 text-center">
      <p>{t("error")}</p>
      <button className="p-3 text-primary underline" onClick={reset}>
        {t("retry")}
      </button>
    </main>
  );
}
