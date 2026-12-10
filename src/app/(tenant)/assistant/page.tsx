import { getTranslations } from "next-intl/server";
import { AssistantPanel } from "@/components/assistant/assistant-panel";

export async function generateMetadata() {
  const t = await getTranslations("assistant");
  return { title: t("title") };
}

export default function AssistantPage() {
  return <AssistantPanel />;
}
