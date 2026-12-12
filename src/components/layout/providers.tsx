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
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <TooltipProvider>
        {children}
        <Toaster position="top-center" richColors closeButton />
      </TooltipProvider>
    </ThemeProvider>
  );
}
