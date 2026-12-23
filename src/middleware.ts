import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isConnected, DEMO_SESSION } from "@/lib/backend";

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();
  if (!isConnected) {
    if (!request.cookies.has(DEMO_SESSION)) {
      const id = crypto.randomUUID();
      request.cookies.set(DEMO_SESSION, id);
      const next = NextResponse.next({ request });
      next.cookies.set(DEMO_SESSION, id, { httpOnly: true, sameSite: "lax", path: "/", secure: request.nextUrl.protocol === "https:" });
      return next;
    }
    return response;
  }
  let next = response;
  const db = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(items) {
        for (const { name, value } of items) request.cookies.set(name, value);
        next = NextResponse.next({ request });
        for (const { name, value, options } of items) next.cookies.set(name, value, options);
        next.headers.set("Cache-Control", "private, no-store");
      },
    },
  });
  const {
    data: { user },
  } = await db.auth.getUser();
  const path = request.nextUrl.pathname;
  const open = ["/login", "/auth/callback", "/find"].includes(path) || path.startsWith("/shortlist/");
  if (!user && !open) {
    if (path.startsWith("/api/")) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return next;
}
export const config = { matcher: ["/((?!_next/|favicon.ico|icon.svg|opengraph-image|api/placeholder/).*)"] };
