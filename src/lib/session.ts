import { cache } from "react";
import { isConnected } from "./backend";
import { serverClient } from "./data/supabase/client";
import { notFound, redirect } from "next/navigation";
import "server-only";
import { cookies } from "next/headers";
import { getRepository } from "@/lib/data";
import { DEMO_TENANT_ID } from "@/lib/data/mock/seed";
import type { Profile } from "@/lib/domain/types";

/**
 * Only the sample dataset uses a role cookie. Connected sessions use Supabase Auth.
 */
export const USER_COOKIE = "jip_user";
export const LOCALE_COOKIE = "jip_locale";

export const sessionUserId = cache(async (): Promise<string | null> => {
  if (isConnected) {
    const {
      data: { user },
    } = await (await serverClient()).auth.getUser();
    return user?.id ?? null;
  }
  const store = await cookies();
  return store.get(USER_COOKIE)?.value ?? DEMO_TENANT_ID;
});

export async function getCurrentUserId() {
  const id = await sessionUserId();
  if (!id) redirect("/login");
  return id;
}

export const getCurrentUser = cache(async (): Promise<Profile> => {
  const repo = await getRepository();
  const id = await getCurrentUserId();
  const profile = (await repo.getProfile(id)) ?? (isConnected ? null : await repo.getProfile(DEMO_TENANT_ID));
  if (!profile) throw new Error("Account profile unavailable");
  return profile;
});

/** For every admin page and action. The layout alone isn't enough: it doesn't run again on client navigation. */
export async function requireAdmin(): Promise<Profile> {
  const user = await getCurrentUser();
  if (user.role !== "admin") notFound();
  return user;
}
