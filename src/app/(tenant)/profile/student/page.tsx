import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { StudentProfileForm } from "@/components/student/student-profile-form";
import { VerificationCard } from "@/components/student/verification-card";
import { getRepository } from "@/lib/data";
import { getCurrentUser } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("student");
  return { title: t("cardTitle") };
}

export default async function StudentProfilePage() {
  const user = await getCurrentUser();
  if (user.role !== "tenant") redirect("/profile");
  const repo = await getRepository();
  const t = await getTranslations("student");
  const [profile, universities] = await Promise.all([repo.getStudentProfile(user.id), repo.listUniversities()]);
  const university = profile ? universities.find((u) => u.id === profile.universityId) : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-bold">{t("cardTitle")}</h1>
        <p className="text-muted-foreground">{t("pageHint")}</p>
      </header>
      <StudentProfileForm profile={profile} universities={universities} />
      {profile && university && (
        <section aria-labelledby="verify-title" className="space-y-3 rounded-3xl border bg-card p-5">
          <h2 id="verify-title" className="font-heading text-lg font-bold">
            {t("verification.title")}
          </h2>
          <VerificationCard verification={profile.verification} domains={university.emailDomains} />
        </section>
      )}
    </div>
  );
}
