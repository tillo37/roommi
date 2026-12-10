"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveStudentProfile } from "@/app/student-actions";
import { Button } from "@/components/ui/button";
import type { StudentProfile, University } from "@/lib/domain/types";
import { StudentFields, draftFrom, draftToInput, emptyDraft, type StudentDraft } from "./student-fields";

export function StudentProfileForm({ profile, universities }: { profile: StudentProfile | null; universities: University[] }) {
  const t = useTranslations("student");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState<StudentDraft>(() => (profile ? draftFrom(profile) : emptyDraft(universities[0]?.id ?? "")));
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const res = await saveStudentProfile(draftToInput(draft));
          if (res.ok) {
            toast.success(t("saved"));
            router.push(res.redirectTo ?? "/profile");
          } else {
            setErrors(res.fieldErrors);
            toast.error(t("errors.invalid"));
          }
        });
      }}
    >
      <div className="rounded-3xl border bg-card p-5">
        <StudentFields value={draft} onChange={setDraft} universities={universities} errors={errors} showVisaExpiry />
      </div>
      {profile && profile.universityId !== draft.universityId && profile.verification.status !== "none" && (
        <p className="rounded-xl bg-warning/10 p-3 text-sm text-warning">{t("universityChangeResets")}</p>
      )}
      <Button type="submit" className="h-12 w-full rounded-xl text-base" disabled={pending}>
        {t("save")}
      </Button>
    </form>
  );
}
