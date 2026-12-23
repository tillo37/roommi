import { getCurrentUser, sessionUserId } from "@/lib/session";
import { isConnected } from "@/lib/backend";
import { Plus } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { BottomNav, DesktopNav } from "./bottom-nav";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

export async function AppShell({ children }: { children: ReactNode }) {
  // Visitors without an account see this shell on the concierge pages.
  const canList = !isConnected || ((await sessionUserId()) !== null && (await getCurrentUser()).role === "landlord");
  const t = await getTranslations("shell");
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="glass sticky top-0 z-30 border-b">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 md:px-10">
          <Logo />
          <DesktopNav />
          <div className="flex items-center gap-1">
            {canList && (
              <Link
                href="/landlord/listings/new"
                className="mr-1 hidden h-9 items-center gap-1.5 rounded-full border border-primary/40 px-3.5 text-sm font-semibold text-primary transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 sm:inline-flex"
              >
                <Plus className="size-4" aria-hidden />
                {t("listYourRoom")}
              </Link>
            )}
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 md:px-10 pb-28 md:pb-12">
        {children}
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
