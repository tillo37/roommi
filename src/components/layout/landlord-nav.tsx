"use client";

import { CalendarCheck, LayoutDashboard, MessageCircle, PlusSquare, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/landlord", key: "dashboard", icon: LayoutDashboard, exact: true },
  { href: "/landlord/requests", key: "requests", icon: CalendarCheck },
  { href: "/landlord/listings/new", key: "newListing", icon: PlusSquare },
  { href: "/landlord/chats", key: "chats", icon: MessageCircle },
  { href: "/profile", key: "profile", icon: UserRound },
] as const;

function active(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname.startsWith(href);
}

export function LandlordNav({ variant }: { variant: "bottom" | "top" }) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  if (variant === "top") {
    return (
      <nav aria-label={t("landlordArea")} className="hidden md:block">
        <ul className="flex items-center gap-1">
          {ITEMS.map(({ href, key, icon: Icon, ...rest }) => {
            const on = active(pathname, href, "exact" in rest);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium",
                    on ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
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
  return (
    <nav aria-label={t("landlordArea")} className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {ITEMS.map(({ href, key, icon: Icon, ...rest }) => {
          const on = active(pathname, href, "exact" in rest);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={on ? "page" : undefined}
                className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium", on ? "text-primary" : "text-muted-foreground")}
              >
                <Icon className="size-6" aria-hidden />
                {t(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
