// Verifies the Claude setup in .env.local with one small request.
// Usage: pnpm claude:check
import Anthropic from "@anthropic-ai/sdk";

const model = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
  console.error("✗ No ANTHROPIC_API_KEY in .env.local (copy .env.example → .env.local and fill it in).");
  process.exit(1);
}

const client = new Anthropic({ maxRetries: 0, timeout: 60_000 });
const started = Date.now();
try {
  const res = await client.messages.create({
    model,
    max_tokens: 2000,
    output_config: { effort: "low" },
    messages: [{ role: "user", content: "Reply with exactly: 보증금 = deposit" }],
  });
  if (res.stop_reason === "refusal") throw new Error("request was declined (refusal)");
  const text = res.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  console.log(`✓ Claude OK — ${model}, ${Date.now() - started} ms, ${res.usage.input_tokens}+${res.usage.output_tokens} tokens`);
  console.log(`  reply: ${text.trim()}`);
} catch (err) {
  if (err instanceof Anthropic.AuthenticationError) console.error("✗ The API key was rejected (401). Check it in the Claude Console.");
  else if (err instanceof Anthropic.PermissionDeniedError) console.error(`✗ Key lacks access to ${model} (403).`);
  else if (err instanceof Anthropic.RateLimitError) console.error("✗ Rate limited (429) — the key works, try again shortly.");
  else if (err instanceof Anthropic.APIConnectionError) console.error("✗ Could not reach api.anthropic.com — check your network/proxy.");
  else console.error(`✗ ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
