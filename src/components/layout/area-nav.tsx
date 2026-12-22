"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface AreaNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  /** Overrides the match on the current path. */
  active?: boolean;
}

/** Five-item navigation: header links on desktop, a tab bar on phones. The highlight glides to the current page. */
export function AreaNav({ variant, label, items }: { variant: "bottom" | "top"; label: string; items: AreaNavItem[] }) {
  const pathname = usePathname();
  const index = items.findIndex((i) => i.active ?? (i.exact ? pathname === i.href : pathname.startsWith(i.href)));
  return variant === "top" ? <TopNav label={label} items={items} index={index} /> : <TabBar label={label} items={items} index={index} />;
}

type Props = { label: string; items: AreaNavItem[]; index: number };

function TopNav({ label, items, index }: Props) {
  const list = useRef<HTMLUListElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const ul = list.current;
    if (!ul) return;
    const measure = () => {
      const li = ul.querySelectorAll<HTMLElement>(":scope > li")[index];
      setPill(li ? { x: li.offsetLeft, w: li.offsetWidth } : null);
    };
    measure();
    // Labels change width when the language or font loads.
    const observer = new ResizeObserver(measure);
    observer.observe(ul);
    return () => observer.disconnect();
  }, [index, label]);
  return (
    <nav aria-label={label} className="relative hidden md:block">
      {pill && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 rounded-full bg-accent shadow-[0_0_24px_-6px_var(--glow)] transition-[transform,width] duration-500 ease-spring motion-reduce:transition-none"
          style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
        />
      )}
      <ul ref={list} className="relative flex items-center gap-1">
        {items.map((item, i) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={i === index ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition-colors duration-200",
                i === index ? "text-accent-foreground" : "text-muted-foreground hover:text-foreground",
                i === index && !pill && "bg-accent",
              )}
            >
              <item.icon className="size-4" aria-hidden />
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function TabBar({ label, items, index }: Props) {
  return (
    <nav aria-label={label} className="glass fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] md:hidden">
      <div className="relative mx-auto max-w-md">
        {index >= 0 && (
          <span
            aria-hidden
            className="absolute top-0 left-0 flex w-1/5 justify-center transition-transform duration-500 ease-spring motion-reduce:transition-none"
            style={{ transform: `translateX(${index * 100}%)` }}
          >
            <span className="h-[3px] w-9 rounded-b-full bg-primary shadow-[0_2px_16px_2px_var(--glow)]" />
          </span>
        )}
        <ul className="grid grid-cols-5">
          {items.map((item, i) => (
            <li key={item.href} className="min-w-0">
              <Link
                href={item.href}
                aria-current={i === index ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-[color,scale] duration-200 active:scale-90",
                  i === index ? "text-primary" : "text-muted-foreground",
                )}
              >
                <item.icon className="size-6" aria-hidden />
                <span className="max-w-full truncate px-0.5">{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
