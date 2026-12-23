"use client";

import { useTranslations } from "next-intl";
import { useDateText } from "@/components/common/use-date-text";
import type { FitReason, WatchReason } from "@/lib/assistant/rank";

export function useReasonText() {
  const t = useTranslations();
  const formatDate = useDateText();
  return {
    fit(r: FitReason): string {
      switch (r.code) {
        case "near_anchor":
          return t("assistant.reasons.fit.near_anchor", { minutes: r.minutes, place: r.place });
        case "sunny":
          return t("assistant.reasons.fit.sunny", { dir: t(`listing.direction.${r.dir as "S"}`) });
        case "near_station":
          return t("assistant.reasons.fit.near_station", { minutes: r.minutes });
        case "flag":
          return t(`flags.${r.flag}`);
        case "maintenance_covers":
          return t("assistant.reasons.fit.maintenance_covers", { count: r.count });
        default:
          return t(`assistant.reasons.fit.${r.code}`);
      }
    },
    watch(r: WatchReason): string {
      switch (r.code) {
        case "high_maintenance":
          return t("assistant.reasons.watch.high_maintenance", { pct: r.pct });
        case "long_min_lease":
          return t("assistant.reasons.watch.long_min_lease", { months: r.months });
        case "available_late":
          return t("assistant.reasons.watch.available_late", {
            date: formatDate(new Date(`${r.date}T00:00:00`), { month: "short", day: "numeric" }),
          });
        case "far_commute":
          return t("assistant.reasons.watch.far_commute", { minutes: r.minutes });
        case "no_elevator_high_floor":
          return t("assistant.reasons.watch.no_elevator_high_floor", { floor: r.floor });
        default:
          return t(`assistant.reasons.watch.${r.code}`);
      }
    },
  };
}
