"use client";

import { Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import { useOptimistic, useTransition } from "react";
import { toggleFavorite } from "@/app/actions";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  listingId,
  initial,
  className,
  variant = "overlay",
}: {
  listingId: string;
  initial: boolean;
  className?: string;
  variant?: "overlay" | "plain";
}) {
  const t = useTranslations("listing");
  const [saved, setSaved] = useOptimistic(initial);
  const [, startTransition] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? t("unfavorite") : t("favorite")}
      onClick={() =>
        startTransition(async () => {
          setSaved(!saved);
          await toggleFavorite(listingId);
        })
      }
      className={cn(
        "grid size-11 place-items-center rounded-full transition-transform outline-none active:scale-90 focus-visible:ring-3 focus-visible:ring-ring/60",
        variant === "overlay" ? "bg-background/85 shadow-sm backdrop-blur" : "border bg-background hover:bg-muted",
        className,
      )}
    >
      <Heart className={cn("size-5", saved ? "fill-rose-500 text-rose-500" : "text-foreground")} aria-hidden />
    </button>
  );
}
