import type { MoveService } from "./estimate";

/**
 * Online moving platforms that work for foreigners (researched Dec 2026). Roommi is not affiliated
 * with any of them; descriptions live in i18n messages (moving.providers.<id>).
 */
export interface MovingProvider {
  id: "miso" | "umove" | "trazy" | "lunote" | "etners";
  name: string;
  url: string;
  english: boolean;
  booking: "app" | "web" | "app_web" | "message";
  services: MoveService[];
  /** Service area as stated by the provider. */
  area: "nationwide" | "capital_area";
}

export const MOVING_PROVIDERS: MovingProvider[] = [
  { id: "miso", name: "Miso (미소)", url: "https://miso.kr", english: true, booking: "app_web", services: ["van_only", "van_helper", "semi_packing", "full_packing", "storage"], area: "nationwide" },
  { id: "umove", name: "Umove Korea", url: "https://www.umovekorea.com/", english: true, booking: "message", services: ["van_helper", "semi_packing", "full_packing"], area: "nationwide" },
  { id: "trazy", name: "Trazy", url: "https://blog.trazy.com/all-about-korea-moving-relocation-service/", english: true, booking: "web", services: ["van_helper"], area: "capital_area" },
  { id: "lunote", name: "LUNOTE", url: "https://apps.apple.com/us/app/lunote-korea-concierge/id6821768153", english: true, booking: "app", services: ["van_helper", "full_packing"], area: "nationwide" },
  { id: "etners", name: "Etners Moving", url: "https://play.google.com/store/apps/details?id=com.etners.moving&hl=en", english: true, booking: "app", services: ["full_packing"], area: "nationwide" },
];
