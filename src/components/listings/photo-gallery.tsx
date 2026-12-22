"use client";

import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, PlayCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import type { ListingPhoto } from "@/lib/domain/types";
import { photoSrcSet, sizedPhoto } from "@/lib/photo-url";
import { cn } from "@/lib/utils";

/** Swipeable photo gallery (touch, mouse drag, arrow buttons and ←/→ keys). */
export function PhotoGallery({ photos, videoUrl, title }: { photos: ListingPhoto[]; videoUrl?: string; title: string }) {
  const t = useTranslations("listing");
  const [emblaRef, embla] = useEmblaCarousel({ loop: false, align: "start" });
  const [index, setIndex] = useState(0);
  const total = photos.length + (videoUrl ? 1 : 0);

  const onSelect = useCallback(() => {
    if (embla) setIndex(embla.selectedScrollSnap());
  }, [embla]);

  useEffect(() => {
    if (!embla) return;
    embla.on("select", onSelect);
    return () => {
      embla.off("select", onSelect);
    };
  }, [embla, onSelect]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={title}
      className="relative -mx-4 overflow-hidden bg-muted sm:mx-0 sm:rounded-3xl"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") embla?.scrollPrev();
        if (e.key === "ArrowRight") embla?.scrollNext();
      }}
    >
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex touch-pan-y">
          {photos.map((p, i) => (
            <div
              key={p.id}
              className="relative aspect-[4/3] min-w-0 flex-[0_0_100%] sm:aspect-[16/9]"
              role="group"
              aria-roledescription="slide"
              aria-label={t("photo", { n: i + 1, total })}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- remote stock photos / storage URLs, sized via srcset */}
              <img
                src={sizedPhoto(p.url, 1200)}
                srcSet={photoSrcSet(p.url, [640, 960, 1400])}
                sizes="(min-width: 1024px) 66vw, 100vw"
                alt={p.caption ?? ""}
                className="size-full object-cover"
                loading={i === 0 ? "eager" : "lazy"}
                draggable={false}
              />
              {p.credit && (
                <a
                  href={p.credit.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute right-3 bottom-3 rounded-full bg-black/45 px-2 py-0.5 text-[11px] text-white/90 hover:bg-black/65"
                >
                  {p.credit.name ? t("photoCredit", { name: p.credit.name }) : t("photoCreditAnon")}
                </a>
              )}
              {p.caption && (
                <span className="absolute bottom-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white">
                  {p.caption}
                </span>
              )}
            </div>
          ))}
          {videoUrl && (
            <div
              className="relative aspect-[4/3] min-w-0 flex-[0_0_100%] bg-black sm:aspect-[16/9]"
              role="group"
              aria-roledescription="slide"
              aria-label={t("video")}
            >
              <video src={videoUrl} controls playsInline preload="none" className="size-full object-contain" aria-label={t("video")} />
            </div>
          )}
        </div>
      </div>

      <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold text-white tabular-nums">
        {index + 1} / {total}
      </span>
      {videoUrl && index < photos.length && (
        <button
          type="button"
          onClick={() => embla?.scrollTo(photos.length)}
          className="absolute left-3 top-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-black/60 px-3 text-xs font-semibold text-white backdrop-blur"
        >
          <PlayCircle className="size-4" aria-hidden />
          {t("video")}
        </button>
      )}
      <button
        type="button"
        onClick={() => embla?.scrollPrev()}
        disabled={index === 0}
        aria-label={t("prevPhoto")}
        className="absolute top-1/2 left-3 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-background/85 shadow disabled:opacity-0 sm:grid"
      >
        <ChevronLeft className="size-5" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => embla?.scrollNext()}
        disabled={index === total - 1}
        aria-label={t("nextPhoto")}
        className="absolute top-1/2 right-3 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-background/85 shadow disabled:opacity-0 sm:grid"
      >
        <ChevronRight className="size-5" aria-hidden />
      </button>
      <div className="pointer-events-none absolute inset-x-0 bottom-1 flex justify-center gap-1.5" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 rounded-full bg-white/70 transition-[width,background-color] duration-300 ease-smooth",
              i === index ? "w-5 bg-white" : "w-1.5",
            )}
          />
        ))}
      </div>
    </section>
  );
}
