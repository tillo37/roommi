"use client";

import { useParams, useRouter } from "next/navigation";
import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from "react";

/**
 * A tapped card's photo travels into the detail page, using the browser's View Transitions API.
 * Browsers without it, and people who prefer reduced motion, get a normal page change.
 */
const NAME = "listing-photo";
/** How long the old page may stay frozen while the real gallery loads, before the loading screen is used instead. */
const PATIENCE_MS = 150;
const GIVE_UP_MS = 1500;

/** The tap in progress. Module state, because the card is gone by the time the detail page appears. */
let trip: { id: string; src: string; landing?: HTMLElement; arrived: (stage: "loading" | "ready") => void } | null = null;

export function PhotoMorphCard({
  id,
  src,
  photo,
  children,
  className,
}: {
  id: string;
  src: string;
  photo: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const frame = useRef<HTMLDivElement>(null);

  function open(e: MouseEvent) {
    const link = e.target instanceof Element ? e.target.closest('a[href^="/listings/"]') : null;
    const href = link?.getAttribute("href");
    if (!href || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    if (trip || !frame.current) return router.push(href);

    frame.current.style.viewTransitionName = NAME;
    const transition = document.startViewTransition(
      () =>
        new Promise<void>((resolve) => {
          const giveUp = setTimeout(resolve, GIVE_UP_MS);
          trip = {
            id,
            src,
            arrived: (stage) => {
              if (stage === "loading") return void setTimeout(resolve, PATIENCE_MS);
              clearTimeout(giveUp);
              resolve();
            },
          };
          router.push(href);
        }),
    );
    // A skipped animation still changes the page, so only the cleanup matters here.
    transition.ready.catch(() => {});
    transition.finished
      .catch(() => {})
      .then(() => {
        // The name must be free again for the next card tapped, including one on the detail page.
        if (trip?.landing) trip.landing.style.viewTransitionName = "";
        trip = null;
        if (frame.current) frame.current.style.viewTransitionName = "";
      });
  }

  return (
    <article className={className} onClickCapture={open}>
      <div ref={frame}>{photo}</div>
      {children}
    </article>
  );
}

/** Where the photo lands. */
export function PhotoMorphTarget({ id, stage = "ready", children }: { id: string; stage?: "loading" | "ready"; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (trip?.id !== id || !ref.current) return;
    ref.current.style.viewTransitionName = NAME;
    trip.landing = ref.current;
    trip.arrived(stage);
  }, [id, stage]);
  return <div ref={ref}>{children}</div>;
}

/** The detail page while it loads: the tapped photo in its final place, with outlines for the text. */
export function PhotoMorphLoading() {
  const { id } = useParams<{ id: string }>();
  const image = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    if (trip?.id === id && trip.src && image.current) {
      image.current.src = trip.src;
      image.current.hidden = false;
    }
  }, [id]);
  return (
    <div className="mx-auto max-w-3xl space-y-5 pt-16">
      <PhotoMorphTarget id={id} stage="loading">
        <div className="relative -mx-4 aspect-[4/3] overflow-hidden bg-muted sm:mx-0 sm:aspect-[16/9] sm:rounded-3xl">
          {/* eslint-disable-next-line @next/next/no-img-element -- the card's photo, already in the browser cache */}
          <img ref={image} alt="" hidden className="size-full object-cover" />
        </div>
      </PhotoMorphTarget>
      <div aria-hidden className="space-y-3">
        <div className="h-4 w-40 animate-pulse rounded-full bg-muted" />
        <div className="h-7 w-4/5 animate-pulse rounded-full bg-muted" />
        <div className="h-36 animate-pulse rounded-3xl bg-muted" />
      </div>
    </div>
  );
}
