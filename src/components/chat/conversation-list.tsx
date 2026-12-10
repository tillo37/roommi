import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import type { Repository } from "@/lib/data/repository";
import type { Profile } from "@/lib/domain/types";

/** Shared by the tenant Chats tab and the landlord dashboard. */
export async function ConversationList({ repo, user, basePath }: { repo: Repository; user: Profile; basePath: string }) {
  const t = await getTranslations("chat");
  const format = await getFormatter();
  const conversations = await repo.listConversations(user.id);
  if (!conversations.length) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
        <MessageCircle className="size-8" aria-hidden />
        <p>{t("empty")}</p>
      </div>
    );
  }
  const rows = await Promise.all(
    conversations.map(async (c) => {
      const [other, listing, messages] = await Promise.all([
        repo.getProfile(c.tenantId === user.id ? c.landlordId : c.tenantId),
        repo.getListing(c.listingId),
        repo.listMessages(c.id, user.id),
      ]);
      const last = messages.at(-1);
      const lastText = last
        ? last.originalLanguage === user.preferredLanguage
          ? last.originalText
          : ((await repo.getTranslation(last.id, user.preferredLanguage))?.translatedText ?? last.originalText)
        : null;
      return { c, other, listing, last, lastText };
    }),
  );
  return (
    <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
      {rows.map(({ c, other, listing, last, lastText }) => (
        <li key={c.id}>
          <Link href={`${basePath}/${c.id}`} className="flex items-center gap-3 p-4 hover:bg-muted/50 focus-visible:bg-muted focus-visible:outline-none">
            <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full text-lg font-bold text-white" style={{ backgroundColor: other?.avatarColor }}>
              {other?.displayName.slice(0, 1)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate font-semibold">{other?.displayName}</p>
                {last && (
                  <time className="shrink-0 text-xs text-muted-foreground" dateTime={last.createdAt}>
                    {format.relativeTime(new Date(last.createdAt))}
                  </time>
                )}
              </div>
              <p className="truncate text-xs text-primary">{listing?.title}</p>
              {lastText && <p className="truncate text-sm text-muted-foreground">{last?.senderId === user.id ? `${t("you")}: ` : ""}{lastText}</p>}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
