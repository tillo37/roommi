"use client";

import { ThemeProvider } from "next-themes";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    function fallback(event: Event) {
      const img = event.target;
      if (img instanceof HTMLImageElement && !img.src.includes("/api/placeholder/") && !img.closest(".leaflet-container")) {
        img.removeAttribute("srcset");
        img.src = "/api/placeholder/roommi?kind=room";
      }
    }
    document.addEventListener("error", fallback, true);
    for (const img of document.images) if (img.complete && !img.naturalWidth && img.src) img.dispatchEvent(new Event("error"));
    return () => document.removeEventListener("error", fallback, true);
  }, []);
  useEffect(() => {
    // One listener for every .spotlight element, instead of one per card.
    if (!window.matchMedia("(hover: hover)").matches) return;
    function track(event: PointerEvent) {
      const el = event.target instanceof Element ? event.target.closest<HTMLElement>(".spotlight") : null;
      if (!el) return;
      const box = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${event.clientX - box.left}px`);
      el.style.setProperty("--my", `${event.clientY - box.top}px`);
    }
    document.addEventListener("pointermove", track, { passive: true });
    return () => document.removeEventListener("pointermove", track);
  }, []);
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
      <TooltipProvider>
        {children}
        <Toaster position="top-center" richColors closeButton />
      </TooltipProvider>
    </ThemeProvider>
  );
}
