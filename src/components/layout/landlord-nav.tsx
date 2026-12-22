"use client";

import { CalendarCheck, LayoutDashboard, MessageCircle, PlusSquare, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { AreaNav } from "./area-nav";

export function LandlordNav({ variant }: { variant: "bottom" | "top" }) {
  const t = useTranslations("nav");
  return (
    <AreaNav
      variant={variant}
      label={t("landlordArea")}
      items={[
        { href: "/landlord", label: t("dashboard"), icon: LayoutDashboard, exact: true },
        { href: "/landlord/requests", label: t("requests"), icon: CalendarCheck },
        { href: "/landlord/listings/new", label: t("newListing"), icon: PlusSquare },
        { href: "/landlord/chats", label: t("chats"), icon: MessageCircle },
        { href: "/profile", label: t("profile"), icon: UserRound },
      ]}
    />
  );
}
