"use client";

import { sizedPhoto } from "@/lib/photo-url";
import { ChevronRight, X } from "lucide-react";
import { SearchLink as Link } from "@/components/listings/search-link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { formatManwon, formatWon, monthlyTotal } from "@/lib/domain/money";
import type { Listing } from "@/lib/domain/types";
import { MapView } from "./map-view";

const SEOUL_INCHEON = { lat: 37.49, lng: 126.83 };

export function MapExplorer({ listings }: { listings: Listing[] }) {
  const t = useTranslations();
  // Nothing selected on open, so the map is free to explore; pick a pin to preview a home.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = listings.find((l) => l.id === selectedId) ?? null;
  const clear = () => setSelectedId(null);

  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]);

  return (
    <div className="relative -mx-4 h-[calc(100dvh-16.5rem)] min-h-[420px] overflow-hidden md:mx-0 md:h-[calc(100dvh-14rem)] md:rounded-3xl md:border">
      <MapView
        className="size-full"
        center={SEOUL_INCHEON}
        zoom={10}
        fitToMarkers
        selectedId={selectedId}
        onSelect={(id) => setSelectedId((cur) => (cur === id ? null : id))}
        onDeselect={clear}
        markers={listings.map((l) => ({
          id: l.id,
          lat: l.lat,
          lng: l.lng,
          label: l.monthlyRent === 0 ? `전세 ${formatManwon(l.deposit)}` : formatManwon(monthlyTotal(l)),
          title: `${l.title} — ${t(`roomType.${l.roomType}`)}`,
        }))}
      />
      {/* Accessible alternative to clicking pins */}
      <label className="absolute top-3 right-3 left-14 z-[500] sm:right-auto sm:w-80">
        <span className="sr-only">{t("nav.listings")}</span>
        <select
          value={selectedId ?? ""}
          onChange={(e) => setSelectedId(e.target.value || null)}
          className="h-10 w-full rounded-full border bg-background/95 px-3 text-sm font-medium shadow"
        >
          <option value="">{t("map.chooseHome", { count: listings.length })}</option>
          {listings.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>
      </label>
      {selected && (
        <div className="absolute inset-x-3 bottom-7 z-[500] md:right-auto md:w-[420px]">
          <button
            type="button"
            onClick={clear}
            aria-label={t("map.closePreview")}
            className="absolute -top-3 -right-3 z-10 grid size-8 place-items-center rounded-full border bg-card text-muted-foreground shadow-md hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
          >
            <X className="size-4" aria-hidden />
          </button>
          <Link
            href={`/listings/${selected.id}`}
            className="flex gap-3 rounded-2xl border bg-card p-3 shadow-lg outline-none focus-visible:ring-3 focus-visible:ring-ring"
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
                  <>전세 {formatWon(selected.deposit)}</>
                ) : (
                  <>
                    <strong>{formatWon(monthlyTotal(selected))}</strong>
                    {t("common.perMonth")} · {t("common.deposit")} {formatWon(selected.deposit)}
                  </>
                )}
              </p>
            </div>
            <ChevronRight className="size-5 self-center text-muted-foreground" aria-hidden />
          </Link>
        </div>
      )}
    </div>
  );
}
