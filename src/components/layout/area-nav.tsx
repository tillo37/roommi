"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export interface AreaNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

/** Five-item navigation shared by the landlord and admin areas: header links on desktop, a tab bar on phones. */
export function AreaNav({ variant, label, items }: { variant: "bottom" | "top"; label: string; items: AreaNavItem[] }) {
  const pathname = usePathname();
  const active = ({ href, exact }: AreaNavItem) => (exact ? pathname === href : pathname.startsWith(href));
  if (variant === "top") {
    return (
      <nav aria-label={label} className="hidden md:block">
        <ul className="flex items-center gap-1">
          {items.map((item) => {
            const on = active(item);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium",
                    on ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <item.icon className="size-4" aria-hidden />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {items.map((item) => {
          const on = active(item);
          return (
            <li key={item.href} className="min-w-0">
              <Link
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium",
                  on ? "text-primary" : "text-muted-foreground",
                )}
              >
                <item.icon className="size-6" aria-hidden />
                <span className="max-w-full truncate px-0.5">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
