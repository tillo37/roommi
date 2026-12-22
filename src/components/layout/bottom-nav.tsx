"use client";

import { Compass, Map, MessageCircle, Sparkles, UserRound } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { searchLink } from "@/lib/explore-params";
import { AreaNav } from "./area-nav";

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

function MainNav({ variant }: { variant: "bottom" | "top" }) {
  const pathname = usePathname();
  const sp = useSearchParams();
  const t = useTranslations("nav");
  return (
    <AreaNav
      variant={variant}
      label={t("main")}
      items={ITEMS.map(({ href, key, icon }) => ({
        href: href === "/" || href === "/map" ? searchLink(href, Object.fromEntries(sp)) : href,
        label: t(key),
        icon,
        active: isActive(pathname, href),
      }))}
    />
  );
}

export const BottomNav = () => <MainNav variant="bottom" />;
export const DesktopNav = () => <MainNav variant="top" />;
