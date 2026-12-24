"use client";

import { Camera, CheckCircle2, Circle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useDateText } from "@/components/common/use-date-text";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveMoveOut } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MOVE_OUT_ITEM_KEYS, type MoveOutItem, type MoveOutReport } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

export function MoveOutForm({ leaseId, report, side }: { leaseId: string; report: MoveOutReport | null; side: "tenant" | "landlord" }) {
  const t = useTranslations("lease");
  const common = useTranslations("common");
  const formatDate = useDateText();
  const [pending, startTransition] = useTransition();
  const [items, setItems] = useState<MoveOutItem[]>(report?.items ?? MOVE_OUT_ITEM_KEYS.map((key) => ({ key, ok: true })));
  const [photos, setPhotos] = useState<string[]>(report?.photoUrls ?? []);
  const [deduction, setDeduction] = useState(String(Math.round((report?.proposedDeduction ?? 0) / 10_000)));

  function save(confirm: boolean) {
    startTransition(async () => {
      const res = await saveMoveOut(leaseId, {
        revision: report?.updatedAt ?? null,
        items: items.map((i) => ({ key: i.key, ok: i.ok, ...(i.note ? { note: i.note } : {}) })),
        photoUrls: photos,
        proposedDeduction: Number(deduction || 0) * 10_000,
        confirm,
      });
      if (!res.ok) toast.error(common("error") + " " + common("retry"));
      if (res.ok) toast.success(confirm ? t(side === "tenant" ? "tenantConfirmed" : "landlordConfirmed") : t("saveChecklist"));
    });
  }

  const confirmations = [
    { label: t("tenantConfirmed"), at: report?.tenantConfirmedAt ?? null },
    { label: t("landlordConfirmed"), at: report?.landlordConfirmedAt ?? null },
  ];

  return (
    <div className="space-y-4">
      <ul className="divide-y rounded-2xl border">
        {items.map((item, i) => (
          <li key={item.key} className="space-y-2 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium">{t(`moveOutItems.${item.key}`)}</span>
              <div className="flex gap-1" role="group" aria-label={t(`moveOutItems.${item.key}`)}>
                {[true, false].map((ok) => (
                  <button
                    key={String(ok)}
                    type="button"
                    aria-pressed={item.ok === ok}
                    onClick={() => setItems(items.map((x, j) => (j === i ? { ...x, ok } : x)))}
                    className={cn(
                      "h-9 rounded-full border px-3 text-xs font-semibold",
                      item.ok === ok
                        ? ok
                          ? "border-success bg-success/10 text-success"
                          : "border-destructive bg-destructive/10 text-destructive"
                        : "text-muted-foreground",
                    )}
                  >
                    {ok ? t("itemOk") : t("itemIssue")}
                  </button>
                ))}
              </div>
            </div>
            {!item.ok && (
              <Input
                aria-label={`${t(`moveOutItems.${item.key}`)} — ${t("notePlaceholder")}`}
                placeholder={t("notePlaceholder")}
                value={item.note ?? ""}
                onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))}
                className="h-10"
              />
            )}
          </li>
        ))}
      </ul>

      <div className="space-y-2">
        <p className="text-sm font-medium">{t("photos")}</p>
        <div className="flex flex-wrap gap-2">
          {photos.map((url) => (
            // eslint-disable-next-line @next/next/no-img-element -- demo placeholders; Supabase Storage later
            <img key={url} src={url} alt="" className="size-20 rounded-xl object-cover" />
          ))}
          <button
            type="button"
            onClick={() =>
              setPhotos([...photos, `/api/placeholder/moveout-${leaseId}-${photos.length}-${Date.now().toString(36)}?kind=room`])
            }
            className="grid size-20 place-items-center rounded-xl border border-dashed text-muted-foreground hover:bg-muted"
            aria-label={t("addPhoto")}
          >
            <Camera className="size-5" aria-hidden />
          </button>
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="deduction">{t("proposedDeduction")} (만원)</Label>
        <Input
          id="deduction"
          inputMode="numeric"
          value={deduction}
          onChange={(e) => setDeduction(e.target.value.replace(/\D/g, ""))}
          className="h-11"
        />
      </div>

      <ul className="grid grid-cols-2 gap-2 text-sm">
        {confirmations.map((c) => (
          <li
            key={c.label}
            className={cn("flex items-center gap-2 rounded-xl p-3", c.at ? "bg-success/10 text-success" : "bg-muted text-muted-foreground")}
          >
            {c.at ? <CheckCircle2 className="size-4" aria-hidden /> : <Circle className="size-4" aria-hidden />}
            <span>
              {c.label}
              <span className="block text-xs">
                {c.at
                  ? formatDate(new Date(c.at), { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
                  : t("notConfirmed")}
              </span>
            </span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="h-auto min-h-11 flex-1 rounded-xl whitespace-normal" disabled={pending} onClick={() => save(false)}>
          {t("saveChecklist")}
        </Button>
        <Button className="h-auto min-h-11 flex-1 rounded-xl whitespace-normal" disabled={pending} onClick={() => save(true)}>
          {side === "tenant" ? t("confirmAsTenant") : t("confirmAsLandlord")}
        </Button>
      </div>
    </div>
  );
}
