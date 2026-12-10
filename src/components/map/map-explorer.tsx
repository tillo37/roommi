"use client";

import { sizedPhoto } from "@/lib/photo-url";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { formatManwon } from "@/lib/domain/money";
import type { Listing } from "@/lib/domain/types";
import { MapView } from "./map-view";

const SEOUL_INCHEON = { lat: 37.49, lng: 126.83 };

export function MapExplorer({ listings }: { listings: Listing[] }) {
  const t = useTranslations();
  const [selectedId, setSelectedId] = useState<string | null>(listings[0]?.id ?? null);
  const selected = listings.find((l) => l.id === selectedId) ?? null;

  return (
    <div className="relative -mx-4 h-[calc(100dvh-16.5rem)] min-h-[420px] overflow-hidden md:mx-0 md:h-[calc(100dvh-14rem)] md:rounded-3xl md:border">
      <MapView
        className="size-full"
        center={SEOUL_INCHEON}
        zoom={10}
        fitToMarkers
        selectedId={selectedId}
        onSelect={setSelectedId}
        markers={listings.map((l) => ({
          id: l.id,
          lat: l.lat,
          lng: l.lng,
          label: l.monthlyRent === 0 ? `전세 ${formatManwon(l.deposit)}` : formatManwon(l.monthlyRent),
          title: `${l.title} — ${t(`roomType.${l.roomType}`)}`,
        }))}
      />
      {/* Accessible alternative to clicking pins */}
      <label className="absolute top-3 left-3 z-[500] max-w-[70%]">
        <span className="sr-only">{t("nav.listings")}</span>
        <select
          value={selectedId ?? ""}
          onChange={(e) => setSelectedId(e.target.value)}
          className="h-10 w-full rounded-full border bg-background/95 px-3 text-sm font-medium shadow"
        >
          {listings.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>
      </label>
      {selected && (
        <Link
          href={`/listings/${selected.id}`}
          className="absolute inset-x-3 bottom-3 z-[500] flex gap-3 rounded-2xl border bg-card p-3 shadow-lg outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- generated SVG placeholders */}
          <img src={sizedPhoto(selected.photos[0]?.url ?? "", 200)} alt="" className="size-20 shrink-0 rounded-xl object-cover" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-primary">
              {t(`roomType.${selected.roomType}`)} · {selected.areaLabel}
            </p>
            <p className="line-clamp-1 font-semibold">{selected.title}</p>
            <p className="text-sm">
              {selected.monthlyRent === 0 ? (
                <>전세 ₩{formatManwon(selected.deposit)}</>
              ) : (
                <>
                  <strong>₩{formatManwon(selected.monthlyRent)}</strong>
                  {t("common.perMonth")} · {t("common.deposit")} ₩{formatManwon(selected.deposit)}
                </>
              )}
            </p>
          </div>
          <ChevronRight className="size-5 self-center text-muted-foreground" aria-hidden />
        </Link>
      )}
    </div>
  );
}
