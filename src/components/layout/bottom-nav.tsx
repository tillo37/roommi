"use client";

import { Compass, Map, MessageCircle, Sparkles, UserRound } from "lucide-react";
import Link from "next/link";
import { searchLink } from "@/lib/explore-params";
import { useSearchParams, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", key: "explore", icon: Compass },
  { href: "/map", key: "map", icon: Map },
  { href: "/assistant", key: "assistant", icon: Sparkles },
  { href: "/chats", key: "chats", icon: MessageCircle },
  { href: "/profile", key: "profile", icon: UserRound },
] as const;

export function isActive(pathname: string, href: string): boolean {
  if (href === "/")
    return pathname === "/" || pathname.startsWith("/listings") || pathname.startsWith("/compare") || pathname.startsWith("/saved");
  return pathname.startsWith(href);
}

export function BottomNav() {
  const pathname = usePathname();
  const sp = useSearchParams();
  const t = useTranslations("nav");
  return (
    <nav
      aria-label={t("main")}
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg supports-[backdrop-filter]:bg-background/75 md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {ITEMS.map(({ href, key, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href === "/" || href === "/map" ? searchLink(href, Object.fromEntries(sp)) : href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className={cn("size-6", active && "stroke-[2.25]")} aria-hidden />
                {t(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function DesktopNav() {
  const pathname = usePathname();
  const sp = useSearchParams();
  const t = useTranslations("nav");
  return (
    <nav aria-label={t("main")} className="hidden md:block">
      <ul className="flex items-center gap-1">
        {ITEMS.map(({ href, key, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href === "/" || href === "/map" ? searchLink(href, Object.fromEntries(sp)) : href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {t(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
