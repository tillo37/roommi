import "server-only";
import { cookies } from "next/headers";
import { getRepository } from "@/lib/data";
import { DEMO_TENANT_ID } from "@/lib/data/mock/seed";
import type { Profile } from "@/lib/domain/types";

/**
 * Demo "auth": the current user is picked from a cookie via the profile page switcher.
 * With Supabase this becomes `supabase.auth.getUser()` + a `profiles` lookup.
 */
export const USER_COOKIE = "jip_user";
export const LOCALE_COOKIE = "jip_locale";

export async function getCurrentUserId(): Promise<string> {
  const store = await cookies();
  return store.get(USER_COOKIE)?.value ?? DEMO_TENANT_ID;
}

export async function getCurrentUser(): Promise<Profile> {
  const repo = getRepository();
  const id = await getCurrentUserId();
  const profile = (await repo.getProfile(id)) ?? (await repo.getProfile(DEMO_TENANT_ID));
  if (!profile) throw new Error("Demo profiles missing from seed");
  return profile;
}
