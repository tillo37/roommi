"use client";

import { Building2, GraduationCap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { signUp } from "@/app/student-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LANGUAGES, type Language, type University } from "@/lib/domain/types";
import { cn } from "@/lib/utils";
import { Field, StudentFields, draftToInput, emptyDraft, selectClass, useFieldError, type StudentDraft } from "./student-fields";

export function OnboardingFlow({ universities, defaultUniversityId }: { universities: University[]; defaultUniversityId: string }) {
  const t = useTranslations("onboarding");
  const tl = useTranslations("languages");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [role, setRole] = useState<"tenant" | "landlord" | null>(null);
  const [name, setName] = useState("");
  const [language, setLanguage] = useState<Language>("en");
  const [speaks, setSpeaks] = useState<Language[]>(["ko"]);
  const [draft, setDraft] = useState<StudentDraft>(() => emptyDraft(defaultUniversityId));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const fieldError = useFieldError(errors);

  function submit() {
    if (!role) return;
    startTransition(async () => {
      const res =
        role === "tenant"
          ? await signUp({ role, displayName: name, preferredLanguage: language, student: draftToInput(draft) })
          : await signUp({ role, displayName: name, preferredLanguage: "ko", speaks });
      if (res.ok) {
        toast.success(t("welcome"));
        router.push(res.redirectTo ?? "/");
        router.refresh();
      } else {
        setErrors(res.fieldErrors);
        toast.error(t("checkFields"));
      }
    });
  }

  if (!role) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {([
          { r: "tenant", icon: GraduationCap, title: t("student"), desc: t("studentDesc") },
          { r: "landlord", icon: Building2, title: t("landlord"), desc: t("landlordDesc") },
        ] as const).map(({ r, icon: Icon, title, desc }) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            className="flex flex-col items-start gap-2 rounded-3xl border bg-card p-5 text-left transition-colors outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Icon className="size-8 text-primary" aria-hidden />
            <span className="font-heading text-lg font-bold">{title}</span>
            <span className="text-sm text-muted-foreground">{desc}</span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="space-y-4 rounded-3xl border bg-card p-5">
        <Field id="displayName" label={t("name")} error={fieldError("displayName")}>
          <Input id="displayName" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="h-11" maxLength={60} />
        </Field>
        {role === "tenant" ? (
          <Field id="language" label={t("chatLanguage")} hint={t("chatLanguageHint")}>
            <select id="language" className={selectClass} value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
              {LANGUAGES.map((l) => <option key={l} value={l}>{tl(l)}</option>)}
            </select>
          </Field>
        ) : (
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">{t("speaks")}</legend>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((l) => {
                const on = speaks.includes(l);
                return (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSpeaks(on ? speaks.filter((x) => x !== l) : [...speaks, l])}
                    className={cn("min-h-10 rounded-full border px-3.5 text-sm font-medium", on ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted")}
                  >
                    {tl(l)}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
      </div>
      {role === "tenant" && (
        <div className="rounded-3xl border bg-card p-5">
          <h2 className="mb-4 font-heading text-lg font-bold">{t("studyTitle")}</h2>
          <StudentFields value={draft} onChange={setDraft} universities={universities} errors={errors} />
        </div>
      )}
      <p className="text-xs text-muted-foreground">{t("demoNote")}</p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" className="h-12 flex-1 rounded-xl" onClick={() => setRole(null)}>
          {t("back")}
        </Button>
        <Button type="submit" className="h-12 flex-[2] rounded-xl text-base" disabled={pending}>
          {t("create")}
        </Button>
      </div>
    </form>
  );
}
