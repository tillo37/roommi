"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { claimTakeover } from "@/app/lease-request-actions";
import { postTakeover, stopTakeover, type TakeoverResult } from "@/app/takeover-actions";
import { useDateText } from "@/components/common/use-date-text";
import { Field, selectClass } from "@/components/student/student-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PHOTO_TYPES } from "@/lib/photo-types";
import { TAKEOVER_NOTE_MAX, TAKEOVER_PHOTOS_MAX, type HandoverOption } from "@/lib/domain/takeover";

function useResult() {
  const t = useTranslations();
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<TakeoverResult | { ok: true; id: string }>, done: string) =>
    startTransition(async () => {
      const result = await action().catch(() => null);
      if (result?.ok) toast.success(done);
      else toast.error(result ? t(`leaseRequest.errors.${result.error}` as "leaseRequest.errors.invalid") : t("common.error"));
    });
  return { pending, run };
}

export function ClaimTakeover({ id }: { id: string }) {
  const t = useTranslations();
  const { pending, run } = useResult();
  const [message, setMessage] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => claimTakeover({ takeoverId: id, message }), t("leaseRequest.sent"));
      }}
    >
      <Field id="claim-message" label={t("leaseRequest.message")}>
        <Textarea
          id="claim-message"
          rows={3}
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t("leaseRequest.messagePlaceholder")}
        />
      </Field>
      <Button type="submit" disabled={pending} className="h-12 w-full text-base">
        {t("leaseRequest.send")}
      </Button>
    </form>
  );
}

/** Uploading needs an account, so the demo leaves the photos out. */
export function PostTakeover({ leaseId, options, uploads }: { leaseId: string; options: HandoverOption[]; uploads: boolean }) {
  const t = useTranslations();
  const formatDate = useDateText();
  const { pending, run } = useResult();
  const [photos, setPhotos] = useState<File[]>([]);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    run(async () => {
      if (photos.length > TAKEOVER_PHOTOS_MAX) return { ok: false, error: "invalid" };
      const files = photos.length ? await import("@/lib/data/supabase/upload-photos") : null;
      const photoUrls = (await files?.uploadPhotos(photos)) ?? [];
      const result = await postTakeover({ leaseId, handover: String(data.get("handover")), note: String(data.get("note")), photoUrls });
      if (!result.ok) await files?.removePhotos(photoUrls);
      return result;
    }, t("takeover.posted"));
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field id="handover" label={t("takeover.handover")}>
        <select id="handover" name="handover" className={selectClass}>
          {options.map((o) => (
            <option key={o.date} value={o.date}>
              {formatDate(new Date(`${o.date}T00:00:00+09:00`), { year: "numeric", month: "short", day: "numeric" })} ·{" "}
              {t("takeover.monthsLeft", { months: o.months })}
            </option>
          ))}
        </select>
      </Field>
      <Field id="takeover-note" label={t("takeover.note")}>
        <Textarea id="takeover-note" name="note" rows={3} maxLength={TAKEOVER_NOTE_MAX} />
      </Field>
      {uploads && (
        <Field id="takeover-photos" label={t("takeover.photos")}>
          <Input
            id="takeover-photos"
            type="file"
            multiple
            accept={PHOTO_TYPES}
            onChange={(e) => setPhotos(Array.from(e.target.files ?? []))}
          />
          <p className="text-xs text-muted-foreground">JPEG · PNG · WebP · {TAKEOVER_PHOTOS_MAX} × 5 MB</p>
        </Field>
      )}
      <Button type="submit" disabled={pending} className="h-11 px-5">
        {t("takeover.post")}
      </Button>
    </form>
  );
}

export function StopTakeover({ id }: { id: string }) {
  const t = useTranslations("takeover");
  const { pending, run } = useResult();
  return (
    <Button variant="outline" className="h-11 px-5" disabled={pending} onClick={() => run(() => stopTakeover(id), t("closed"))}>
      {t("stop")}
    </Button>
  );
}
