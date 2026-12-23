import { UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { switchDemoUser } from "@/app/actions";
import { AdminNav } from "@/components/admin/admin-nav";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { isConnected } from "@/lib/backend";
import { DEMO_ADMIN_ID } from "@/lib/data/mock/seed";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const isAdmin = (await getCurrentUser()).role === "admin";
  if (!isAdmin && isConnected) notFound();
  const t = await getTranslations("admin");
  const nav = await getTranslations("nav");
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="glass sticky top-0 z-30 border-b">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-2">
            <Logo href={isAdmin ? "/admin" : "/"} />
            <span className="hidden rounded-full bg-foreground px-2 py-0.5 text-xs font-semibold text-background sm:block">
              {t("area")}
            </span>
          </div>
          {isAdmin && <AdminNav variant="top" />}
          <div className="flex items-center gap-1">
            <LanguageSwitcher />
            {/* Narrow phones have no room for it. The profile page has the same setting. */}
            <span className="hidden sm:contents">
              <ThemeToggle />
            </span>
            {isAdmin && (
              <Link
                href="/profile"
                aria-label={nav("profile")}
                className={buttonVariants({ variant: "ghost", size: "icon", className: "size-10 rounded-full" })}
              >
                <UserRound className="size-5" aria-hidden />
              </Link>
            )}
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-28 md:pb-12">
        {isAdmin ? (
          children
        ) : (
          <div className="mx-auto max-w-md space-y-4 rounded-3xl border bg-card p-8 text-center">
            <p>{t("gate")}</p>
            <form action={switchDemoUser.bind(null, DEMO_ADMIN_ID)}>
              <button className={buttonVariants({ className: "h-11 px-5" })}>{t("openDemo")}</button>
            </form>
          </div>
        )}
      </main>
      {isAdmin && <AdminNav variant="bottom" />}
    </div>
  );
}
