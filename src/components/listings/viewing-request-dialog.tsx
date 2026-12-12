"use client";

import { CalendarPlus, Plus, Trash2, Video, Footprints } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { requestViewing } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ViewingMode } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

function defaultSlot(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(18, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ViewingRequestDialog({
  listingId,
  triggerClassName,
  triggerVariant = "default",
}: {
  listingId: string;
  triggerClassName?: string;
  triggerVariant?: "default" | "outline";
}) {
  const t = useTranslations("viewing");
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<ViewingMode>("video");
  const [slots, setSlots] = useState<string[]>([defaultSlot(1), defaultSlot(2)]);
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();

  function submit() {
    const iso = slots.filter(Boolean).map((s) => new Date(s + "+09:00").toISOString());
    if (!iso.some((s) => new Date(s).getTime() > Date.now())) {
      toast.error(t("needSlot"));
      return;
    }
    startTransition(async () => {
      const res = await requestViewing({ listingId, mode, slots: iso, note: note.trim() || undefined });
      if (res.ok) {
        toast.success(t("sent"));
        setOpen(false);
      } else toast.error(t("needSlot"));
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant={triggerVariant} className={cn("h-12 rounded-xl text-base", triggerClassName)}>
            <CalendarPlus aria-hidden />
            {t("title")}
          </Button>
        }
      />
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">{t("mode")}</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["video", "in_person"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className={cn(
                  "flex h-14 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  mode === m ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted",
                )}
              >
                {m === "video" ? <Video className="size-4" aria-hidden /> : <Footprints className="size-4" aria-hidden />}
                {t(m)}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Asia/Seoul · KST (UTC+9)</p>
          {slots.map((s, i) => (
            <div key={i} className="flex items-end gap-2">
              <div className="flex-1 space-y-1">
                <Label htmlFor={`slot-${i}`} className="text-xs text-muted-foreground">
                  {t("slot", { n: i + 1 })}
                </Label>
                <Input
                  id={`slot-${i}`}
                  type="datetime-local"
                  value={s}
                  onChange={(e) => setSlots(slots.map((x, j) => (j === i ? e.target.value : x)))}
                  className="h-11"
                />
              </div>
              {slots.length > 1 && (
                <Button
                  variant="ghost"
                  size="icon-lg"
                  aria-label={t("removeSlot")}
                  onClick={() => setSlots(slots.filter((_, j) => j !== i))}
                >
                  <Trash2 aria-hidden />
                </Button>
              )}
            </div>
          ))}
          {slots.length < 3 && (
            <Button variant="outline" className="h-10 w-full" onClick={() => setSlots([...slots, defaultSlot(slots.length + 1)])}>
              <Plus aria-hidden />
              {t("addSlot")}
            </Button>
          )}
        </div>
        <div className="space-y-1">
          <Label htmlFor="viewing-note">{t("note")}</Label>
          <Textarea
            id="viewing-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("notePlaceholder")}
            maxLength={500}
          />
        </div>
        <DialogFooter>
          <Button className="h-12 w-full rounded-xl text-base" onClick={submit} disabled={pending}>
            {t("send")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
