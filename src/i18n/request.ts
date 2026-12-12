import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";
import { UI_LOCALES, type UiLocale } from "@/lib/domain/types";
import { LOCALE_COOKIE, getCurrentUser, sessionUserId } from "@/lib/session";

function isUiLocale(v: string | undefined): v is UiLocale {
  return Boolean(v && (UI_LOCALES as readonly string[]).includes(v));
}

/**
 * Locale resolution: explicit cookie → landlords default to Korean → user's preferred language
 * if the UI supports it → English.
 */
export default getRequestConfig(async () => {
  const store = await cookies();
  const fromCookie = store.get(LOCALE_COOKIE)?.value;
  let locale: UiLocale = "en";
  if (isUiLocale(fromCookie)) {
    locale = fromCookie;
  } else if (await sessionUserId()) {
    const user = await getCurrentUser();
    if (user.role === "landlord") locale = "ko";
    else if (isUiLocale(user.preferredLanguage)) locale = user.preferredLanguage;
  }
  const messages = (await import(`../messages/${locale}.json`)).default;
  return { locale, messages, timeZone: "Asia/Seoul" };
});
