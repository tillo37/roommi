import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import type { Repository } from "./repository";
import { createMockRepository, type MockRepository } from "./mock/mock-repository";
import { restoreDemoLeases } from "./mock/demo-leases";
import { DEMO_SESSION, DEMO_LEASES, isConnected } from "../backend";
import { serverClient } from "./supabase/client";
import { createSupabaseRepository } from "./supabase/repository";

const globalStore = globalThis as typeof globalThis & { roommiStores?: Map<string, { at: number; repo: MockRepository }> };
const stores = (globalStore.roommiStores ??= new Map());
export const getRepository = cache(async (): Promise<Repository> => {
  if (isConnected) return createSupabaseRepository(await serverClient());
  if (process.env.DATA_BACKEND && process.env.DATA_BACKEND !== "mock") throw Error("Invalid DATA_BACKEND");
  const jar = await cookies();
  const id = jar.get(DEMO_SESSION)?.value;
  if (!id) return createMockRepository();
  const now = Date.now();
  for (const [key, v] of stores) if (now - v.at > 3600000) stores.delete(key);
  const repo = stores.get(id)?.repo ?? createMockRepository(Math.max(0, Number(new Date().toISOString().slice(0, 4)) - 2026));
  stores.delete(id);
  if (stores.size >= 200) stores.delete(stores.keys().next().value!);
  stores.set(id, { at: now, repo });
  await restoreDemoLeases(repo, jar.get(DEMO_LEASES)?.value);
  return repo;
});
export type { Repository, ListingFilter, ListingSort, NewListingInput } from "./repository";
