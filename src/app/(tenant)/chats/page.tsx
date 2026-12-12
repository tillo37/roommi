import { getTranslations } from "next-intl/server";
import { ConversationList } from "@/components/chat/conversation-list";
import { getRepository } from "@/lib/data";
import { getCurrentUser } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("chat");
  return { title: t("title") };
}

export default async function ChatsPage() {
  const t = await getTranslations("chat");
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="font-heading text-2xl font-bold">{t("title")}</h1>
      <ConversationList repo={await getRepository()} user={await getCurrentUser()} basePath="/chats" />
    </div>
  );
}
