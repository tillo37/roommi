"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { createListing } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  DIRECTIONS,
  FOREIGNER_FLAGS,
  HEATING_TYPES,
  LANGUAGES,
  MAINTENANCE_INCLUDES,
  OPTIONS,
  ROOM_TYPES,
  type ViewingChecklist,
} from "@/lib/domain/types";
import { DISTRICT_KEYS } from "@/lib/explore-params";
import { cn } from "@/lib/utils";

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4 rounded-3xl border bg-card p-5">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden>
        <p className="font-heading text-lg font-bold">{title}</p>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </fieldset>
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string[]; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error?.length ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error[0]}
        </p>
      ) : null}
    </div>
  );
}

function Toggles<T extends string>({
  values,
  selected,
  onChange,
  label,
}: {
  values: readonly T[];
  selected: T[];
  onChange: (v: T[]) => void;
  label: (v: T) => string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {values.map((v) => {
        const on = selected.includes(v);
        return (
          <button
            key={v}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? selected.filter((x) => x !== v) : [...selected, v])}
            className={cn(
              "min-h-10 rounded-full border px-3.5 text-sm font-medium",
              on ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
            )}
          >
            {label(v)}
          </button>
        );
      })}
    </div>
  );
}

function Select<T extends string>({
  id,
  value,
  values,
  onChange,
  label,
}: {
  id: string;
  value: T;
  values: readonly T[];
  onChange: (v: T) => void;
  label: (v: T) => string;
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base"
    >
      {values.map((v) => (
        <option key={v} value={v}>
          {label(v)}
        </option>
      ))}
    </select>
  );
}

const inThreeWeeks = () => new Date(Date.now() + 21 * 86_400_000).toISOString().slice(0, 10);

export function NewListingForm({ connected }: { connected: boolean }) {
  const [photos, setPhotos] = useState<File[]>([]);
  const t = useTranslations();
  const f = (k: string) => t(`landlord.form.${k}` as "landlord.form.title");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [v, setV] = useState({
    title: "",
    description: "",
    roomType: "one_room" as (typeof ROOM_TYPES)[number],
    district: "inha" as (typeof DISTRICT_KEYS)[number],
    addressKo: "",
    areaLabel: "",
    deposit: "500",
    monthlyRent: "45",
    maintenanceFee: "5",
    maintenanceIncludes: ["water"] as (typeof MAINTENANCE_INCLUDES)[number][],
    sizeM2: "20",
    floor: "2",
    totalFloors: "5",
    availableFrom: inThreeWeeks(),
    minLeaseMonths: "12",
    options: ["aircon", "washer", "fridge"] as (typeof OPTIONS)[number][],
    petsAllowed: false,
    smokingAllowed: false,
    flags: [] as (typeof FOREIGNER_FLAGS)[number][],
    photoCount: "3",
    videoUrl: "",
    maxLeaseMonths: "24",
    furnished: true,
    acceptsForeignStudents: true,
    acceptsSemesterLease: false,
    depositNegotiable: false,
    landlordLanguages: ["ko"] as (typeof LANGUAGES)[number][],
  });
  const [c, setC] = useState<ViewingChecklist>({
    sunlightDirection: "S",
    waterPressure: "high",
    moldHumidity: "none",
    noiseLevel: "medium",
    nearestStation: "",
    walkMinutesToStation: 5,
    nearestBusStopMinutes: 3,
    heatingType: "floor_gas",
    internet: "tenant_contracts",
    security: { doorLock: true, cctv: false, intercom: false, securityGuard: false },
    notes: "",
  });
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => setV((s) => ({ ...s, [k]: val }));
  const num = (s: string) => (s.trim() === "" ? NaN : Number(s));
  const err = (k: string) => errors[k];
  const aria = (k: string) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

  function submit(status: "draft" | "published") {
    const payload = {
      ...v,
      status,
      deposit: num(v.deposit) * 10_000,
      monthlyRent: num(v.monthlyRent) * 10_000,
      maintenanceFee: num(v.maintenanceFee) * 10_000,
      sizeM2: num(v.sizeM2),
      floor: num(v.floor),
      totalFloors: num(v.totalFloors),
      minLeaseMonths: num(v.minLeaseMonths),
      maxLeaseMonths: v.maxLeaseMonths.trim() === "" ? null : num(v.maxLeaseMonths),
      photoCount: connected ? photos.length : num(v.photoCount),
      videoUrl: v.videoUrl.trim() || undefined,
      checklist: { ...c, notes: c.notes?.trim() || undefined },
    };
    startTransition(async () => {
      const uploads: string[] = [];
      const db = connected ? (await import("@/lib/data/supabase/browser")).browserClient() : null;
      try {
        if (db) {
          const {
            data: { user },
          } = await db.auth.getUser();
          if (!user || !photos.length || photos.length > 10) throw Error();
          for (const file of photos) {
            const ext = new Map([
              ["image/jpeg", "jpg"],
              ["image/png", "png"],
              ["image/webp", "webp"],
            ]).get(file.type);
            if (!ext || file.size > 5 * 1024 * 1024) throw Error();
            const path = user.id + "/" + crypto.randomUUID() + "." + ext;
            const { error } = await db.storage.from("listing-media").upload(path, file);
            if (error) throw error;
            uploads.push(path);
          }
        }
        const res = await createListing(payload, uploads);
        if (res.ok) {
          toast.success(f("created"));
          router.push("/landlord");
        } else {
          setErrors(res.fieldErrors);
          throw Error();
        }
      } catch {
        toast.error(f("invalid"));
        if (uploads.length) await db?.storage.from("listing-media").remove(uploads);
      }
    });
  }

  return (
    <form
      className="mx-auto max-w-2xl space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit("published");
      }}
      noValidate
    >
      <header>
        <h1 className="font-heading text-2xl font-bold">{f("title")}</h1>
        <p className="text-sm text-muted-foreground">{f("subtitle")}</p>
      </header>

      <Section title={f("basics")}>
        <Field id="title" label={f("titleLabel")} error={err("title")}>
          <Input id="title" value={v.title} onChange={(e) => set("title", e.target.value)} className="h-11" {...aria("title")} />
        </Field>
        <Field id="description" label={f("descriptionLabel")} error={err("description")}>
          <Textarea
            id="description"
            value={v.description}
            onChange={(e) => set("description", e.target.value)}
            rows={4}
            {...aria("description")}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="roomType" label={f("roomType")}>
            <Select
              id="roomType"
              value={v.roomType}
              values={ROOM_TYPES}
              onChange={(x) => set("roomType", x)}
              label={(x) => t(`roomType.${x}`)}
            />
          </Field>
          <Field id="district" label={f("district")}>
            <Select
              id="district"
              value={v.district}
              values={DISTRICT_KEYS}
              onChange={(x) => set("district", x)}
              label={(x) => t(`districts.${x}`)}
            />
          </Field>
        </div>
        <Field id="addressKo" label={f("address")} error={err("addressKo")}>
          <Input
            id="addressKo"
            value={v.addressKo}
            onChange={(e) => set("addressKo", e.target.value)}
            placeholder="인천광역시 미추홀구 인하로 100"
            className="h-11"
            {...aria("addressKo")}
          />
        </Field>
        <Field id="areaLabel" label={f("areaLabel")} error={err("areaLabel")}>
          <Input
            id="areaLabel"
            value={v.areaLabel}
            onChange={(e) => set("areaLabel", e.target.value)}
            placeholder="Yonghyeon-dong, Michuhol-gu"
            className="h-11"
            {...aria("areaLabel")}
          />
        </Field>
      </Section>

      <Section title={f("prices")}>
        <div className="grid grid-cols-3 gap-3">
          {(["deposit", "monthlyRent", "maintenanceFee"] as const).map((k) => (
            <Field
              key={k}
              id={k}
              label={f(k === "monthlyRent" ? "rent" : k === "maintenanceFee" ? "maintenance" : "deposit")}
              error={err(k)}
            >
              <Input
                id={k}
                inputMode="numeric"
                value={v[k]}
                onChange={(e) => set(k, e.target.value.replace(/[^\d]/g, ""))}
                className="h-11"
                {...aria(k)}
              />
            </Field>
          ))}
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">{f("maintenanceIncludes")}</p>
          <Toggles
            values={MAINTENANCE_INCLUDES}
            selected={v.maintenanceIncludes}
            onChange={(x) => set("maintenanceIncludes", x)}
            label={(x) => t(`includes.${x}`)}
          />
        </div>
      </Section>

      <Section title={f("details")}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {(["sizeM2", "floor", "totalFloors", "minLeaseMonths", "maxLeaseMonths"] as const).map((k) => (
            <Field
              key={k}
              id={k}
              label={f(k === "sizeM2" ? "size" : k === "minLeaseMonths" ? "minLease" : k === "maxLeaseMonths" ? "maxLease" : k)}
              error={err(k)}
            >
              <Input
                id={k}
                inputMode="decimal"
                value={v[k]}
                onChange={(e) => set(k, e.target.value.replace(/[^\d.-]/g, ""))}
                className="h-11"
                {...aria(k)}
              />
            </Field>
          ))}
          <Field id="availableFrom" label={f("availableFrom")} error={err("availableFrom")}>
            <Input
              id="availableFrom"
              type="date"
              value={v.availableFrom}
              onChange={(e) => set("availableFrom", e.target.value)}
              className="h-11"
            />
          </Field>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">{f("options")}</p>
          <Toggles values={OPTIONS} selected={v.options} onChange={(x) => set("options", x)} label={(x) => t(`options.${x}`)} />
        </div>
        <p className="text-xs text-muted-foreground">{f("leaseHint")}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {(["furnished", "acceptsForeignStudents", "acceptsSemesterLease", "depositNegotiable"] as const).map((k) => (
            <div key={k} className="flex items-center justify-between gap-3 rounded-xl bg-muted/60 p-3">
              <Label htmlFor={k}>{f(k)}</Label>
              <Switch id={k} checked={v[k]} onCheckedChange={(x) => set(k, x)} aria-describedby={err(k) ? `${k}-error` : undefined} />
            </div>
          ))}
        </div>
        {err("acceptsSemesterLease") && (
          <p id="acceptsSemesterLease-error" className="text-sm text-destructive">
            {f("semesterNeedsShortMin")}
          </p>
        )}
        <div className="space-y-2">
          <p className="text-sm font-medium">{f("landlordLanguages")}</p>
          <Toggles
            values={LANGUAGES}
            selected={v.landlordLanguages}
            onChange={(x) => set("landlordLanguages", x)}
            label={(x) => t(`languages.${x}`)}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl bg-muted/60 p-3">
            <Label htmlFor="pets">{f("pets")}</Label>
            <Switch id="pets" checked={v.petsAllowed} onCheckedChange={(x) => set("petsAllowed", x)} />
          </div>
          <div className="flex items-center justify-between rounded-xl bg-muted/60 p-3">
            <Label htmlFor="smoking">{f("smoking")}</Label>
            <Switch id="smoking" checked={v.smokingAllowed} onCheckedChange={(x) => set("smokingAllowed", x)} />
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">{f("flags")}</p>
          <Toggles values={FOREIGNER_FLAGS} selected={v.flags} onChange={(x) => set("flags", x)} label={(x) => t(`flags.${x}`)} />
        </div>
      </Section>

      <Section title={f("checklist")} hint={f("checklistHint")}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="sun" label={t("listing.sunlight")}>
            <Select
              id="sun"
              value={c.sunlightDirection}
              values={DIRECTIONS}
              onChange={(x) => setC({ ...c, sunlightDirection: x })}
              label={(x) => t("listing.facing", { dir: t(`listing.direction.${x}`) })}
            />
          </Field>
          <Field id="water" label={t("listing.waterPressure")}>
            <Select
              id="water"
              value={c.waterPressure}
              values={["low", "medium", "high"] as const}
              onChange={(x) => setC({ ...c, waterPressure: x })}
              label={(x) => t(`listing.pressure.${x}`)}
            />
          </Field>
          <Field id="mold" label={t("listing.mold")}>
            <Select
              id="mold"
              value={c.moldHumidity}
              values={["none", "minor", "visible"] as const}
              onChange={(x) => setC({ ...c, moldHumidity: x })}
              label={(x) => t(`listing.moldLevel.${x}`)}
            />
          </Field>
          <Field id="noise" label={t("listing.noise")}>
            <Select
              id="noise"
              value={c.noiseLevel}
              values={["low", "medium", "high"] as const}
              onChange={(x) => setC({ ...c, noiseLevel: x })}
              label={(x) => t(`listing.level.${x}`)}
            />
          </Field>
          <Field id="heating" label={t("listing.heating")}>
            <Select
              id="heating"
              value={c.heatingType}
              values={HEATING_TYPES}
              onChange={(x) => setC({ ...c, heatingType: x })}
              label={(x) => t(`listing.heatingType.${x}`)}
            />
          </Field>
          <Field id="internet" label={t("listing.internet")}>
            <Select
              id="internet"
              value={c.internet}
              values={["included_fiber", "included_basic", "tenant_contracts"] as const}
              onChange={(x) => setC({ ...c, internet: x })}
              label={(x) => t(`listing.internetType.${x}`)}
            />
          </Field>
        </div>
        <Field id="station" label={f("station")} error={err("checklist")}>
          <Input
            id="station"
            value={c.nearestStation}
            onChange={(e) => setC({ ...c, nearestStation: e.target.value })}
            placeholder="Inha Univ. Stn (Suin-Bundang Line)"
            className="h-11"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field id="walk" label={f("walk")}>
            <Input
              id="walk"
              inputMode="numeric"
              value={String(c.walkMinutesToStation)}
              onChange={(e) => setC({ ...c, walkMinutesToStation: Number(e.target.value.replace(/\D/g, "")) || 0 })}
              className="h-11"
            />
          </Field>
          <Field id="bus" label={f("busMin")}>
            <Input
              id="bus"
              inputMode="numeric"
              value={String(c.nearestBusStopMinutes)}
              onChange={(e) => setC({ ...c, nearestBusStopMinutes: Number(e.target.value.replace(/\D/g, "")) || 0 })}
              className="h-11"
            />
          </Field>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">{t("listing.security")}</p>
          <Toggles
            values={["doorLock", "cctv", "intercom", "securityGuard"] as const}
            selected={(Object.keys(c.security) as Array<keyof ViewingChecklist["security"]>).filter((k) => c.security[k])}
            onChange={(sel) =>
              setC({
                ...c,
                security: {
                  doorLock: sel.includes("doorLock"),
                  cctv: sel.includes("cctv"),
                  intercom: sel.includes("intercom"),
                  securityGuard: sel.includes("securityGuard"),
                },
              })
            }
            label={(x) => t(`listing.securityItems.${x}`)}
          />
        </div>
        <Field id="notes" label={f("notes")}>
          <Textarea id="notes" value={c.notes ?? ""} onChange={(e) => setC({ ...c, notes: e.target.value })} rows={2} />
        </Field>
      </Section>

      <Section title={f("photos")} hint={connected ? "JPEG · PNG · WebP · 1–10 × 5 MB" : f("photosHint")}>
        <div className="grid grid-cols-2 gap-3">
          {connected ? (
            <Input
              type="file"
              aria-label={f("photos")}
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setPhotos(Array.from(e.target.files ?? []))}
            />
          ) : (
            <Field id="photoCount" label={f("photoCount")} error={err("photoCount")}>
              <Input
                id="photoCount"
                type="number"
                min={1}
                max={10}
                value={v.photoCount}
                onChange={(e) => set("photoCount", e.target.value)}
                className="h-11"
              />
            </Field>
          )}
          <Field id="videoUrl" label={f("videoUrl")} error={err("videoUrl")}>
            <Input
              id="videoUrl"
              type="url"
              value={v.videoUrl}
              onChange={(e) => set("videoUrl", e.target.value)}
              className="h-11"
              {...aria("videoUrl")}
            />
          </Field>
        </div>
      </Section>

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] flex gap-2 rounded-2xl border bg-background/95 p-2 shadow-lg backdrop-blur md:bottom-4">
        <Button type="button" variant="outline" className="h-12 flex-1 rounded-xl" disabled={pending} onClick={() => submit("draft")}>
          {f("saveDraft")}
        </Button>
        <Button type="submit" className="h-12 flex-[2] rounded-xl text-base" disabled={pending}>
          {f("publish")}
        </Button>
      </div>
    </form>
  );
}
