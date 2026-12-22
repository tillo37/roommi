"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

/** Full-bleed horizontal scroller with snap, an edge fade and desktop arrow buttons. */
export function RowScroller({ children, prevLabel, nextLabel }: { children: ReactNode; prevLabel: string; nextLabel: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  const btn =
    "absolute top-1/3 z-10 hidden size-10 place-items-center rounded-full glass border shadow-lg transition-[background-color,scale] duration-200 ease-smooth hover:bg-accent active:scale-90 focus-visible:ring-3 focus-visible:ring-ring/50 md:grid";
  return (
    <div className="relative -mx-4 md:-mx-10">
      <ul
        ref={ref}
        className="no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto scroll-smooth px-4 pb-2 md:scroll-px-10 md:px-10"
      >
        {children}
      </ul>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-background to-transparent md:w-16"
      />
      <button type="button" onClick={() => scroll(-1)} aria-label={prevLabel} className={`${btn} left-4`}>
        <ChevronLeft className="size-5" aria-hidden />
      </button>
      <button type="button" onClick={() => scroll(1)} aria-label={nextLabel} className={`${btn} right-4`}>
        <ChevronRight className="size-5" aria-hidden />
      </button>
    </div>
  );
}
