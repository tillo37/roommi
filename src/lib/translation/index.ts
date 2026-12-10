import "server-only";
import { isClaudeConfigured } from "@/lib/ai/claude";
import { claudeTranslator } from "./claude-translator";
import { demoTranslator, type Translator } from "./translator";

export function getTranslator(): Translator {
  return isClaudeConfigured() ? claudeTranslator : demoTranslator;
}
