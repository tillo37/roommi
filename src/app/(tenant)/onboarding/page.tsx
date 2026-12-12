import { isConnected } from "@/lib/backend";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { OnboardingFlow } from "@/components/student/onboarding-flow";
import { getRepository } from "@/lib/data";

export async function generateMetadata() {
  const t = await getTranslations("onboarding");
  return { title: t("title") };
}

export default async function OnboardingPage() {
  if (isConnected) redirect("/profile");
  const t = await getTranslations("onboarding");
  const universities = await (await getRepository()).listUniversities();
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-bold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </header>
      <OnboardingFlow universities={universities} defaultUniversityId={universities.find((u) => u.isPartner)?.id ?? universities[0].id} />
    </div>
  );
}
