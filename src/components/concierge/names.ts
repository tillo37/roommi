import { useTranslations } from "next-intl";
import type { ContactMethod } from "@/lib/domain/lead";
import { SEMESTER_MONTHS, YEAR_MONTHS } from "@/lib/domain/lease-request";

/** App names are the same in every language. */
const APPS = { kakao: "KakaoTalk", telegram: "Telegram", wechat: "WeChat", whatsapp: "WhatsApp" };

export function useContactMethodName() {
  const t = useTranslations("concierge.methods");
  return (method: ContactMethod) => (method === "email" || method === "phone" ? t(method) : APPS[method]);
}

export function useStayName() {
  const t = useTranslations("leaseRequest");
  return (months: number) =>
    months === SEMESTER_MONTHS ? t("terms.semester") : months === YEAR_MONTHS ? t("terms.year") : t("months", { months });
}
