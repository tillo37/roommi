"use client";

import { FileText, HandHeart, House, LayoutDashboard, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { AreaNav } from "@/components/layout/area-nav";

export function AdminNav({ variant }: { variant: "bottom" | "top" }) {
  const t = useTranslations();
  return (
    <AreaNav
      variant={variant}
      label={t("admin.area")}
      items={[
        { href: "/admin", label: t("admin.overview"), icon: LayoutDashboard, exact: true },
        { href: "/admin/leads", label: t("leads.title"), icon: HandHeart },
        { href: "/admin/listings", label: t("nav.listings"), icon: House },
        { href: "/admin/people", label: t("admin.people"), icon: Users },
        { href: "/admin/requests", label: t("nav.requests"), icon: FileText },
      ]}
    />
  );
}
