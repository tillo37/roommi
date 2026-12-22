import { Footprints, GraduationCap, House, TrainFront } from "lucide-react";
import { cn } from "@/lib/utils";

/** Trips this long or longer fill the whole line. */
const FULL_SCALE_MINUTES = 60;

/**
 * The trip from home to campus. The lit part grows with the travel time on a fixed scale, so homes can be
 * compared at a glance: a short line means close.
 */
export function CommuteLine({
  minutes,
  mode,
  label,
  className,
}: {
  minutes: number;
  mode: "walk" | "transit";
  label: string;
  className?: string;
}) {
  const share = Math.min(1, Math.max(0.12, minutes / FULL_SCALE_MINUTES));
  const Mode = mode === "walk" ? Footprints : TrainFront;
  return (
    <div className={cn("space-y-1.5", className)}>
      <p className="flex items-center gap-1.5 text-xs font-semibold text-signal">
        <Mode className="size-3.5 shrink-0" aria-hidden />
        <span className="min-w-0 truncate">{label}</span>
      </p>
      <div aria-hidden className="flex items-center gap-1.5">
        <House className="size-3.5 shrink-0 text-primary" />
        <div className="relative h-4 flex-1">
          <span className="absolute inset-x-0 top-1/2 border-t border-dashed border-foreground/20" />
          <span className="absolute inset-y-0 left-0" style={{ width: `calc(${share} * (100% - 1rem))` }}>
            <span className="reveal-line absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-primary to-signal" />
            <GraduationCap className="absolute top-1/2 left-full size-4 -translate-y-1/2 text-signal" />
          </span>
        </div>
      </div>
    </div>
  );
}
