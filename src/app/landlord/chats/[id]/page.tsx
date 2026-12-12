import { isConnected } from "@/lib/backend";
import { notFound } from "next/navigation";
import { ChatThread } from "@/components/chat/chat-thread";
import { loadThread } from "@/lib/chat/service";
import { getRepository } from "@/lib/data";
import { getCurrentUser } from "@/lib/session";

export default async function LandlordChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const thread = await loadThread(await getRepository(), id, await getCurrentUser());
  if (!thread) notFound();
  return <ChatThread connected={isConnected} initial={thread} backHref="/landlord/chats" />;
}
