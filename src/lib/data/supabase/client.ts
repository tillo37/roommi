import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Database } from "./database.types";

export const serverClient = cache(async () => {
  const store = await cookies();
  return createServerClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(items) {
        // Middleware refreshes cookies for read-only Server Components.
        try {
          for (const { name, value, options } of items) store.set(name, value, options);
        } catch {}
      },
    },
  });
});
