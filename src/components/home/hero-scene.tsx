"use client";

import { useRef, type ReactNode } from "react";

/** Gives the hero depth: layers read --px and --py (-1 to 1) and shift slightly with the mouse. */
export function HeroScene({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  return (
    <section
      ref={ref}
      aria-labelledby="hero-title"
      className={className}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        const box = ref.current.getBoundingClientRect();
        ref.current.style.setProperty("--px", String(((e.clientX - box.left) / box.width) * 2 - 1));
        ref.current.style.setProperty("--py", String(((e.clientY - box.top) / box.height) * 2 - 1));
      }}
      onPointerLeave={() => {
        ref.current?.style.setProperty("--px", "0");
        ref.current?.style.setProperty("--py", "0");
      }}
    >
      {children}
    </section>
  );
}
