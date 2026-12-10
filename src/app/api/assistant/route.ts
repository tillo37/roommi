import { NextResponse } from "next/server";
import { z } from "zod";
import { runAssistant } from "@/lib/assistant/service";
import { preferencesSchema } from "@/lib/assistant/schema";
import { getRepository } from "@/lib/data";
import { todayIso } from "@/lib/domain/rent";

const bodySchema = z
  .object({
    message: z.string().trim().min(1).max(2000).nullable().default(null),
    previous: preferencesSchema.nullable().default(null),
    editedPreferences: preferencesSchema.nullable().default(null),
    history: z
      .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(2000) }))
      .max(12)
      .default([]),
  })
  .refine((b) => b.message !== null || b.editedPreferences !== null, { message: "message or editedPreferences required" });

export async function POST(req: Request) {
  const json: unknown = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request", issues: z.flattenError(parsed.error) }, { status: 400 });
  }
  // TODO(rate-limit): add per-user rate limiting before exposing the Claude-backed route publicly.
  const result = await runAssistant(getRepository(), { ...parsed.data, today: todayIso() });
  return NextResponse.json(result);
}
