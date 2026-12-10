import type en from "../messages/en.json";
import type { UiLocale } from "@/lib/domain/types";

declare module "next-intl" {
  interface AppConfig {
    Messages: typeof en;
    Locale: UiLocale;
  }
}
