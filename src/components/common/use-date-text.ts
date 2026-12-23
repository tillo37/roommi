"use client";

import { useLocale } from "next-intl";
import { dateText, type DateTextOptions } from "@/lib/date-text";

/** For dates in client components, which render once on the server and again in the browser. */
export function useDateText() {
  const locale = useLocale();
  return (date: Date, options: DateTextOptions) => dateText(locale, date, options);
}
