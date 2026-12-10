import type { Language, QuickReplyTemplateId, TranslationProvider } from "@/lib/domain/types";

export interface ChatMessageView {
  id: string;
  mine: boolean;
  originalText: string;
  originalLanguage: Language;
  /** Text in the reader's language (equals originalText when no translation is needed). */
  text: string;
  translatedFrom: Language | null;
  provider: TranslationProvider | null;
  templateId: QuickReplyTemplateId | null;
  createdAt: string;
}

export interface ChatThreadView {
  conversationId: string;
  readerLanguage: Language;
  listing: { id: string; title: string; photoUrl: string | null } | null;
  other: { id: string; displayName: string; avatarColor: string; preferredLanguage: Language } | null;
  messages: ChatMessageView[];
}
