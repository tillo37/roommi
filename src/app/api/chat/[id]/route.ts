import { NextResponse } from "next/server";
import { z } from "zod";
import { loadThread } from "@/lib/chat/service";
import { getRepository } from "@/lib/data";
import { QUICK_REPLY_TEMPLATES } from "@/lib/domain/types";
import { getCurrentUser } from "@/lib/session";
import { QUICK_REPLIES } from "@/lib/translation/templates";

/**
 * Polling endpoint for a conversation. With Supabase this becomes a Realtime subscription on
 * `messages` (filter conversation_id=eq.<id>); the client keeps the same `ChatThreadView` shape.
 */
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const thread = await loadThread(
    await getRepository(),
    id,
    await getCurrentUser(),
    new URL(_req.url).searchParams.get("after") ?? undefined,
  );
  if (!thread) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!thread.messages.length && new URL(_req.url).searchParams.has("after")) return new Response(null, { status: 204 });
  return NextResponse.json(thread);
}

const postSchema = z.union([
  z.object({ text: z.string().trim().min(1).max(2000) }),
  z.object({ templateId: z.enum(QUICK_REPLY_TEMPLATES) }),
]);

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const repo = await getRepository();
  const user = await getCurrentUser();
  if (!(await repo.getConversation(id, user.id))) return NextResponse.json({ error: "not_found" }, { status: 404 });

  // The original language is the sender's chosen language (settings). TODO: auto-detect per message.
  const lang = user.preferredLanguage;
  await repo.addMessage(
    "templateId" in parsed.data
      ? {
          conversationId: id,
          senderId: user.id,
          originalLanguage: lang,
          originalText: QUICK_REPLIES[parsed.data.templateId][lang],
          templateId: parsed.data.templateId,
        }
      : { conversationId: id, senderId: user.id, originalLanguage: lang, originalText: parsed.data.text },
  );
  const thread = await loadThread(repo, id, user);
  return NextResponse.json(thread);
}
