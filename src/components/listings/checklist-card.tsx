import {
  Bus,
  Droplets,
  Flame,
  ShieldCheck,
  Sun,
  TrainFront,
  Volume2,
  Waves,
  Wifi,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { ViewingChecklist } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

type Tone = "good" | "ok" | "bad";

function toneClass(tone: Tone): string {
  return tone === "good" ? "text-success" : tone === "bad" ? "text-destructive" : "text-warning";
}

function Row({ icon, label, value, tone }: { icon: ReactNode; label: string; value: ReactNode; tone?: Tone }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 py-3">
      <dt className="contents">
        <span className="row-span-2 mt-0.5 grid size-9 place-items-center rounded-xl bg-muted text-muted-foreground">{icon}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </dt>
      <dd className={cn("col-start-2 text-[15px] font-medium", tone && toneClass(tone))}>{value}</dd>
    </div>
  );
}

const sunTone = (d: ViewingChecklist["sunlightDirection"]): Tone =>
  d === "S" || d === "SE" || d === "SW" ? "good" : d === "N" || d === "NE" || d === "NW" ? "bad" : "ok";

/** The landlord's remote-viewing answers, presented so a tenant can judge without visiting. */
export function ChecklistCard({ checklist }: { checklist: ViewingChecklist | null }) {
  const t = useTranslations("listing");
  return (
    <section aria-labelledby="checklist-title" className="rounded-3xl border bg-card p-5 shadow-xs">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
          <ShieldCheck className="size-5" aria-hidden />
        </span>
        <div>
          <h2 id="checklist-title" className="font-heading text-lg font-bold">{t("checklistTitle")}</h2>
          <p className="text-sm text-muted-foreground">{t("checklistSubtitle")}</p>
        </div>
      </div>
      {!checklist ? (
        <p className="mt-4 text-sm text-muted-foreground">{t("noChecklist")}</p>
      ) : (
        <dl className="mt-2 grid divide-y sm:grid-cols-2 sm:gap-x-6 sm:divide-y-0">
          <Row
            icon={<Sun className="size-4.5" aria-hidden />}
            label={t("sunlight")}
            value={t("facing", { dir: t(`direction.${checklist.sunlightDirection}`) })}
            tone={sunTone(checklist.sunlightDirection)}
          />
          <Row
            icon={<Droplets className="size-4.5" aria-hidden />}
            label={t("waterPressure")}
            value={t(`pressure.${checklist.waterPressure}`)}
            tone={checklist.waterPressure === "high" ? "good" : checklist.waterPressure === "low" ? "bad" : "ok"}
          />
          <Row
            icon={<Waves className="size-4.5" aria-hidden />}
            label={t("mold")}
            value={t(`moldLevel.${checklist.moldHumidity}`)}
            tone={checklist.moldHumidity === "none" ? "good" : checklist.moldHumidity === "visible" ? "bad" : "ok"}
          />
          <Row
            icon={<Volume2 className="size-4.5" aria-hidden />}
            label={t("noise")}
            value={t(`level.${checklist.noiseLevel}`)}
            tone={checklist.noiseLevel === "low" ? "good" : checklist.noiseLevel === "high" ? "bad" : "ok"}
          />
          <Row
            icon={<TrainFront className="size-4.5" aria-hidden />}
            label={t("transit")}
            value={
              <>
                {checklist.nearestStation}
                <span className="block text-sm font-normal text-muted-foreground">{t("walkMin", { min: checklist.walkMinutesToStation })}</span>
              </>
            }
            tone={checklist.walkMinutesToStation <= 7 ? "good" : checklist.walkMinutesToStation > 12 ? "bad" : undefined}
          />
          <Row icon={<Bus className="size-4.5" aria-hidden />} label={t("bus")} value={t("walkMin", { min: checklist.nearestBusStopMinutes })} />
          <Row icon={<Flame className="size-4.5" aria-hidden />} label={t("heating")} value={t(`heatingType.${checklist.heatingType}`)} />
          <Row icon={<Wifi className="size-4.5" aria-hidden />} label={t("internet")} value={t(`internetType.${checklist.internet}`)} />
          <div className="py-3 sm:col-span-2">
            <dt className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-4" aria-hidden />
              {t("security")}
            </dt>
            <dd>
              <ul className="flex flex-wrap gap-1.5">
                {(Object.keys(checklist.security) as Array<keyof ViewingChecklist["security"]>).map((k) => (
                  <li
                    key={k}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-medium",
                      checklist.security[k] ? "bg-success/10 text-success" : "bg-muted text-muted-foreground line-through",
                    )}
                  >
                    {t(`securityItems.${k}`)}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
          {checklist.notes && <p className="rounded-xl bg-muted p-3 text-sm sm:col-span-2">{checklist.notes}</p>}
        </dl>
      )}
    </section>
  );
}
