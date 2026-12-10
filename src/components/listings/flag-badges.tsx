import { BadgeCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ForeignerFlag } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

export function FlagBadges({ flags, max, className }: { flags: ForeignerFlag[]; max?: number; className?: string }) {
  const t = useTranslations("flags");
  const shown = max ? flags.slice(0, max) : flags;
  const rest = flags.length - shown.length;
  if (!flags.length) return null;
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {shown.map((f) => (
        <li
          key={f}
          className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success"
        >
          <BadgeCheck className="size-3.5" aria-hidden />
          {t(f)}
        </li>
      ))}
      {rest > 0 && <li className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">+{rest}</li>}
    </ul>
  );
}
