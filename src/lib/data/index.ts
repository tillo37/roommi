import "server-only";
import type { Repository } from "./repository";
import { createMockRepository } from "./mock/mock-repository";

/**
 * Returns the active data backend. To switch to Supabase, implement `Repository` in
 * `./supabase/supabase-repository.ts` and return it here when `DATA_BACKEND=supabase`.
 */
const globalForRepo = globalThis as unknown as { __jipRepo?: Repository; __jipRepoVersion?: number };
/** Bump when the Repository interface changes so a running dev server rebuilds the store. */
const REPO_VERSION = 4;

export function getRepository(): Repository {
  const backend = process.env.DATA_BACKEND ?? "mock";
  if (backend !== "mock") {
    throw new Error(`DATA_BACKEND="${backend}" is not implemented yet — see README "Switching to Supabase".`);
  }
  // Keep one in-memory store across hot reloads and route handlers in the same process.
  if (!globalForRepo.__jipRepo || globalForRepo.__jipRepoVersion !== REPO_VERSION) {
    globalForRepo.__jipRepo = createMockRepository();
    globalForRepo.__jipRepoVersion = REPO_VERSION;
  }
  return globalForRepo.__jipRepo;
}

export type { Repository, ListingFilter, ListingSort, NewListingInput } from "./repository";
