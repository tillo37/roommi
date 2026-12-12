import { redirect } from "next/navigation";
import { serverClient } from "@/lib/data/supabase/client";
import { isConnected } from "@/lib/backend";
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  if (isConnected && code) {
    const { error } = await (await serverClient()).auth.exchangeCodeForSession(code);
    if (!error) redirect("/profile/student");
  }
  redirect("/login?error=1");
}
