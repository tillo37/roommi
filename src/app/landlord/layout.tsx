import { switchDemoUser } from "@/app/actions";
import { isConnected } from "@/lib/backend";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { LandlordNav } from "@/components/layout/landlord-nav";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/session";

export default async function LandlordLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const t = await getTranslations();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-2">
            <Logo href="/landlord" />
            <span className="hidden sm:block rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
              {t("nav.landlordArea")}
            </span>
          </div>
          <LandlordNav variant="top" />
          <div className="flex items-center gap-1">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-28 md:pb-12">
        {user.role === "landlord" ? (
          children
        ) : (
          <div className="mx-auto max-w-md space-y-4 rounded-3xl border p-8 text-center">
            {!isConnected ? (
              <form action={switchDemoUser.bind(null, "ll-kim")}>
                <button className={buttonVariants()}>{t("profile.landlord")} · 김민수</button>
              </form>
            ) : (
              <p>{t("nav.landlordArea")}</p>
            )}
            <Link href="/profile" className={buttonVariants({ className: "h-11 px-5" })}>
              {t("nav.profile")}
            </Link>
          </div>
        )}
      </main>
      <LandlordNav variant="bottom" />
    </div>
  );
}
