import "server-only";
import { ClaudeUnavailableError } from "@/lib/ai/claude";
import type { Repository } from "@/lib/data/repository";
import type { Profile } from "@/lib/domain/types";
import { getOrTranslate } from "@/lib/translation/cache";
import { getTranslator } from "@/lib/translation";
import { demoTranslator } from "@/lib/translation/translator";
import type { ChatMessageView, ChatThreadView } from "./types";

/** Build the thread as `reader` sees it: every message in the reader's preferred language. */
export async function loadThread(
  repo: Repository,
  conversationId: string,
  reader: Profile,
  after?: string,
): Promise<ChatThreadView | null> {
  const conv = await repo.getConversation(conversationId, reader.id);
  if (!conv) return null;
  const [messages, listing, other] = await Promise.all([
    repo.listMessages(conversationId, reader.id),
    repo.getListing(conv.listingId),
    repo.getProfile(conv.tenantId === reader.id ? conv.landlordId : conv.tenantId),
  ]);
  const cursor = after ? messages.findIndex((m) => m.id === after) : -1;
  const target = reader.preferredLanguage;
  const translator = getTranslator();

  const views: ChatMessageView[] = await Promise.all(
    messages.slice(cursor + 1).map(async (m) => {
      let tr = null;
      try {
        tr = await getOrTranslate(repo, translator, m, target);
      } catch (e) {
        if (!(e instanceof ClaudeUnavailableError)) throw e;
        tr = await getOrTranslate(repo, demoTranslator, m, target);
      }
      return {
        id: m.id,
        mine: m.senderId === reader.id,
        originalText: m.originalText,
        originalLanguage: m.originalLanguage,
        text: tr?.translatedText ?? m.originalText,
        translatedFrom: tr ? m.originalLanguage : null,
        provider: tr?.provider ?? null,
        templateId: m.templateId ?? null,
        createdAt: m.createdAt,
      };
    }),
  );

  return {
    conversationId,
    readerLanguage: target,
    listing: listing ? { id: listing.id, title: listing.title, photoUrl: listing.photos[0]?.url ?? null } : null,
    other: other
      ? { id: other.id, displayName: other.displayName, avatarColor: other.avatarColor, preferredLanguage: other.preferredLanguage }
      : null,
    messages: views,
  };
}
