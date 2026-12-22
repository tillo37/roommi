"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { DEMO_SESSION, DEMO_LEASES, isConnected } from "@/lib/backend";
import { serverClient } from "@/lib/data/supabase/client";
import { LOCALE_COOKIE, USER_COOKIE, getCurrentUser } from "@/lib/session";

export async function resetDemo() {
  if (isConnected) redirect("/");
  const jar = await cookies();
  for (const key of [USER_COOKIE, LOCALE_COOKIE, DEMO_SESSION, DEMO_LEASES]) jar.delete(key);
  revalidatePath("/", "layout");
  redirect("/");
}
export async function signOut() {
  if (isConnected) await (await serverClient()).auth.signOut({ scope: "local" });
  (await cookies()).delete(LOCALE_COOKIE);
  redirect("/login");
}
export async function authenticate(data: FormData) {
  if (!isConnected) redirect("/");
  const client = await serverClient();
  const intent = data.get("intent");
  if (intent === "google" && process.env.SITE_URL && process.env.ENABLE_GOOGLE === "true") {
    const result = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: new URL("/auth/callback", process.env.SITE_URL).href },
    });
    if (result.data.url) redirect(result.data.url);
    redirect("/login?error=1");
  }
  const parsed = z
    .object({
      email: z.email(),
      password: z.string().min(8).max(128),
      role: z.enum(["tenant", "landlord"]),
      name: z.string().trim().max(80),
    })
    .safeParse(Object.fromEntries(data));
  if (!parsed.success) redirect("/login?error=1");
  const { email, password, role, name } = parsed.data;
  const result =
    intent === "register"
      ? await client.auth.signUp({ email, password, options: { data: { display_name: name || "Roommi", role } } })
      : await client.auth.signInWithPassword({ email, password });
  if (result.error) redirect("/login?error=1");
  if (!result.data.session) redirect("/login?confirm=1");
  const user = await getCurrentUser();
  redirect(user.role === "admin" ? "/admin" : user.role === "landlord" ? "/landlord" : intent === "register" ? "/profile/student" : "/");
}
