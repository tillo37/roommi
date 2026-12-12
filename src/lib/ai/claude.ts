import "server-only";
import { isConnected } from "@/lib/backend";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/**
 * Thin server-only wrapper around the Anthropic SDK.
 * - Returns null when ANTHROPIC_API_KEY is not set → callers use deterministic fallbacks.
 * - Structured JSON output is parsed and validated against a zod schema by the SDK.
 * - Server-side refusal fallback is enabled (`fallbacks: "default"`), so a safety-classifier
 *   decline is retried on a fallback model inside the same request.
 */
export const CLAUDE_MODEL = process.env.ANTHROPIC_MODEL ?? "claude-opus-5-5";

let budget = { hour: -1, used: 0 };
function allowDemoAI() {
  const hour = Math.floor(Date.now() / 3600000);
  if (hour !== budget.hour) budget = { hour, used: 0 };
  return ++budget.used <= 40;
}
let client: Anthropic | null = null;

/** True when the SDK has credentials to use (API key or auth token, set in .env.local). */
export function isClaudeConfigured(): boolean {
  return (
    (isConnected || process.env.ENABLE_DEMO_AI === "true") && Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN)
  );
}

function getClient(): Anthropic | null {
  if (!isClaudeConfigured()) return null;
  client ??= new Anthropic({ timeout: 12000, maxRetries: 0 });
  return client;
}

/** Why a Claude call didn't produce a result — surfaced to the UI so "offline mode" is never a mystery. */
export type ClaudeFailure = "no_key" | "invalid_key" | "rate_limited" | "refusal" | "truncated" | "bad_output" | "api_error" | "network";

export class ClaudeUnavailableError extends Error {
  constructor(
    readonly reason: ClaudeFailure,
    detail?: string,
  ) {
    super(`Claude unavailable: ${reason}${detail ? ` (${detail})` : ""}`);
    this.name = "ClaudeUnavailableError";
  }
}

function fail(reason: ClaudeFailure, detail?: string): never {
  const err = new ClaudeUnavailableError(reason, detail);
  if (reason !== "no_key") console.warn(`[claude] ${err.message}`);
  throw err;
}

/** One structured-output call. Throws ClaudeUnavailableError on any failure so callers can fall back. */
export async function claudeJson<S extends z.ZodType>(opts: {
  system: string;
  user: string;
  schema: S;
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
}): Promise<z.infer<S>> {
  const anthropic = getClient();
  if (!anthropic) throw new ClaudeUnavailableError("no_key");
  if (isConnected) {
    const { serverClient } = await import("@/lib/data/supabase/client");
    const { data } = await (await serverClient()).rpc("reserve_ai_call");
    if (!data) fail("rate_limited");
  } else if (!allowDemoAI()) fail("rate_limited");
  try {
    const response = await anthropic.beta.messages.parse({
      model: CLAUDE_MODEL,
      // Opus 5.5 always thinks and thinking counts toward max_tokens, so leave headroom.
      max_tokens: opts.maxTokens ?? 16_000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: opts.system,
      messages: [{ role: "user", content: opts.user }],
      output_config: { effort: opts.effort ?? "low", format: betaZodOutputFormat(opts.schema) },
    });
    if (response.stop_reason === "refusal") fail("refusal", response.stop_details?.category ?? undefined);
    if (response.stop_reason === "max_tokens") fail("truncated");
    if (response.parsed_output == null) fail("bad_output");
    // Re-validate: structured outputs guarantee shape, zod enforces our refinements too.
    return opts.schema.parse(response.parsed_output);
  } catch (error) {
    if (error instanceof ClaudeUnavailableError) throw error;
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError)
      fail("invalid_key", String(error.status));
    if (error instanceof Anthropic.RateLimitError) fail("rate_limited");
    if (error instanceof Anthropic.APIConnectionError) fail("network", error.message);
    if (error instanceof Anthropic.APIError) fail("api_error", `${error.status} ${error.message}`);
    if (error instanceof Error && error.name === "ZodError") fail("bad_output", error.message);
    throw error;
  }
}
