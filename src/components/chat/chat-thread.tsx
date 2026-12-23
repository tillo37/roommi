"use client";

import { toast } from "sonner";
import { ArrowUp, ChevronLeft, Languages } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useDateText } from "@/components/common/use-date-text";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ChatMessageView, ChatThreadView } from "@/lib/chat/types";
import { QUICK_REPLY_TEMPLATES, type QuickReplyTemplateId } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

const POLL_MS = 3000;

// A POST and an incoming Realtime refresh can finish in either order.
function mergeThread(old: ChatThreadView, next: ChatThreadView): ChatThreadView {
  if (old.conversationId !== next.conversationId) return old;
  const messages = new Map(old.messages.map((m) => [m.id, m]));
  for (const m of next.messages) messages.set(m.id, m);
  return { ...next, messages: [...messages.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(-100) };
}

function Bubble({ m }: { m: ChatMessageView }) {
  const t = useTranslations();
  const formatDate = useDateText();
  const [showOriginal, setShowOriginal] = useState(false);
  const translated = m.translatedFrom !== null && m.provider !== "demo";
  return (
    <li className={cn("flex flex-col gap-1", m.mine ? "items-end" : "items-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2.5 leading-relaxed whitespace-pre-wrap",
          m.mine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-muted",
        )}
        lang={showOriginal || !translated ? m.originalLanguage : undefined}
      >
        {showOriginal ? m.originalText : m.text}
      </div>
      <div className="flex items-center gap-2 px-1 text-[11px] text-muted-foreground">
        <time dateTime={m.createdAt}>{formatDate(new Date(m.createdAt), { hour: "numeric", minute: "2-digit" })}</time>
        {translated && (
          <>
            <span aria-hidden>·</span>
            <button
              type="button"
              onClick={() => setShowOriginal((v) => !v)}
              aria-pressed={showOriginal}
              className="inline-flex min-h-6 items-center gap-1 rounded underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <Languages className="size-3" aria-hidden />
              {showOriginal
                ? t("chat.showTranslation")
                : `${t("chat.translatedFrom", { language: t(`languages.${m.originalLanguage}`) })} · ${t("chat.showOriginal")}`}
            </button>
          </>
        )}
      </div>
      {m.provider === "demo" && !showOriginal && <p className="px-1 text-[11px] text-warning">{t("chat.demoTranslation")}</p>}
    </li>
  );
}

export function ChatThread({ initial, backHref, connected }: { connected: boolean; initial: ChatThreadView; backHref: string }) {
  const t = useTranslations();
  const [thread, setThread] = useState(initial);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const count = thread.messages.length;
  const latest = useRef(thread.messages.at(-1)?.id);
  useEffect(() => {
    latest.current = thread.messages.at(-1)?.id;
  }, [thread]);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/chat/" + initial.conversationId + "?after=" + encodeURIComponent(latest.current ?? ""), {
      cache: "no-store",
    });
    if (res.ok && res.status !== 204) {
      const next = (await res.json()) as ChatThreadView;
      setThread((old) => mergeThread(old, next));
    }
  }, [initial.conversationId]);

  useEffect(() => {
    let disposed = false;
    let subscribed = false;
    let close: (() => void) | undefined;
    let inFlight = false;
    let queued = false;
    const sync = async () => {
      if (disposed || document.visibilityState !== "visible") return;
      if (inFlight) {
        queued = true;
        return;
      }
      inFlight = true;
      try {
        await refresh();
      } catch {
        /* Retry on the next tick or when connectivity returns. */
      } finally {
        inFlight = false;
        if (queued) {
          queued = false;
          void sync();
        }
      }
    };
    if (connected)
      void import("@/lib/data/supabase/browser")
        .then(async ({ browserClient }) => {
          if (disposed) return;
          const db = browserClient();
          const {
            data: { session },
          } = await db.auth.getSession();
          if (!session || disposed) return;
          await db.realtime.setAuth(session.access_token);
          if (disposed) return;
          const channel = db
            .channel("chat:" + initial.conversationId)
            .on(
              "postgres_changes",
              { event: "INSERT", schema: "public", table: "messages", filter: "conversation_id=eq." + initial.conversationId },
              () => void sync(),
            )
            .subscribe((status) => {
              subscribed = status === "SUBSCRIBED";
              if (subscribed) void sync();
            });
          close = () => void db.removeChannel(channel);
        })
        .catch(() => {
          subscribed = false;
        });
    // A channel can stay subscribed while missing an insert. Reconcile on a
    // bounded interval even then, and immediately when a tab comes back.
    let skipTick = false;
    const id = setInterval(() => {
      skipTick = subscribed && !skipTick;
      if (skipTick) return;
      void sync();
    }, POLL_MS);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("online", sync);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("online", sync);
      close?.();
      clearInterval(id);
    };
  }, [refresh, connected, initial.conversationId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [count]);

  async function send(body: { text: string } | { templateId: QuickReplyTemplateId }) {
    if (sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/chat/${initial.conversationId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const next = (await res.json()) as ChatThreadView;
        setThread((old) => mergeThread(old, next));
        if ("text" in body) setText((current) => (current.trim() === body.text ? "" : current));
      } else throw Error();
    } catch {
      toast.error(t("common.error") + " " + t("common.retry"));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col pb-44">
      <header className="sticky top-14 z-20 -mx-4 flex items-center gap-3 border-b bg-background/95 px-4 py-2 backdrop-blur">
        <Link href={backHref} aria-label={t("common.back")} className="-ml-2 grid size-11 place-items-center rounded-full hover:bg-muted">
          <ChevronLeft className="size-5" aria-hidden />
        </Link>
        {thread.other && (
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-full font-bold text-white"
            style={{ backgroundColor: thread.other.avatarColor }}
          >
            {thread.other.displayName.slice(0, 1)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-semibold">{thread.other?.displayName}</h1>
          {thread.listing && (
            <Link href={`/listings/${thread.listing.id}`} className="block truncate text-xs text-muted-foreground hover:underline">
              {t("chat.aboutListing", { title: thread.listing.title })}
            </Link>
          )}
        </div>
      </header>

      <p className="my-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <Languages className="size-3.5" aria-hidden />
        {t("chat.readingIn", { language: t(`languages.${thread.readerLanguage}`) })}
      </p>

      <ol className="flex flex-col gap-3" aria-live="polite" aria-label={t("chat.title")}>
        {thread.messages.map((m) => (
          <Bubble key={m.id} m={m} />
        ))}
      </ol>
      <div ref={endRef} />

      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t bg-background/95 backdrop-blur md:bottom-0">
        <div className="mx-auto max-w-2xl space-y-2 p-3">
          <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3" role="group" aria-label={t("chat.quickReplies")}>
            {QUICK_REPLY_TEMPLATES.map((id) => (
              <button
                key={id}
                type="button"
                disabled={sending}
                onClick={() => void send({ templateId: id })}
                className="h-9 shrink-0 rounded-full border bg-card px-3 text-sm font-medium hover:bg-muted disabled:opacity-50"
              >
                {t(`chat.templates.${id}`)}
              </button>
            ))}
          </div>
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) void send({ text: text.trim() });
            }}
          >
            <label htmlFor="chat-input" className="sr-only">
              {t("chat.messageLabel")}
            </label>
            <Textarea
              id="chat-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  if (text.trim()) void send({ text: text.trim() });
                }
              }}
              rows={1}
              maxLength={2000}
              placeholder={t("chat.placeholder")}
              className="max-h-32 min-h-12 resize-none rounded-2xl text-base"
            />
            <Button
              type="submit"
              size="icon-lg"
              className="size-12 shrink-0 rounded-full"
              disabled={sending || !text.trim()}
              aria-label={t("common.send")}
            >
              <ArrowUp className="size-5" aria-hidden />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
