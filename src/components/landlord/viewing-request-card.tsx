"use client";

import { Footprints, Video } from "lucide-react";
import { useTranslations } from "next-intl";
import { useDateText } from "@/components/common/use-date-text";
import { useTransition } from "react";
import { toast } from "sonner";
import { respondToViewing } from "@/app/actions";
import { Button } from "@/components/ui/button";
import type { ViewingRequest } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

export function ViewingRequestCard({
  request,
  tenantName,
  listingTitle,
  canRespond,
}: {
  request: ViewingRequest;
  tenantName: string;
  listingTitle: string;
  canRespond: boolean;
}) {
  const t = useTranslations();
  const formatDate = useDateText();
  const [pending, startTransition] = useTransition();
  const fmt = (iso: string) => formatDate(new Date(iso), { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const statusTone =
    request.status === "accepted" ? "bg-success/10 text-success" : request.status === "pending" ? "bg-warning/10 text-warning" : "bg-muted text-muted-foreground";
  return (
    <article className="space-y-3 rounded-2xl border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-semibold">
            {request.mode === "video" ? <Video className="size-4" aria-hidden /> : <Footprints className="size-4" aria-hidden />}
            {t("landlord.requestFrom", { name: tenantName, mode: t(`viewing.${request.mode}`) })}
          </p>
          <p className="truncate text-sm text-muted-foreground">{listingTitle}</p>
        </div>
        <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold", statusTone)}>{t(`viewing.status.${request.status}`)}</span>
      </div>
      {request.note && <p className="rounded-xl bg-muted p-3 text-sm">“{request.note}”</p>}
      {request.status === "accepted" && request.acceptedSlot ? (
        <p className="text-sm font-medium text-success">{t("viewing.acceptedFor", { date: fmt(request.acceptedSlot) })}</p>
      ) : request.status === "pending" && canRespond ? (
        <div className="space-y-2">
          {request.slots.map((slot) => (
            <Button
              key={slot}
              variant="outline"
              disabled={pending}
              className="h-11 w-full justify-between rounded-xl"
              onClick={() =>
                startTransition(async () => {
                  await respondToViewing(request.id, slot);
                  toast.success(t("viewing.acceptedFor", { date: fmt(slot) }));
                })
              }
            >
              {fmt(slot)}
              <span className="text-primary">{t("viewing.accept")}</span>
            </Button>
          ))}
          <Button
            variant="ghost"
            disabled={pending}
            className="h-10 w-full text-destructive"
            onClick={() => startTransition(() => respondToViewing(request.id, null))}
          >
            {t("viewing.decline")}
          </Button>
        </div>
      ) : (
        <ul className="text-sm text-muted-foreground">
          {request.slots.map((s) => (
            <li key={s}>{fmt(s)}</li>
          ))}
        </ul>
      )}
    </article>
  );
}
