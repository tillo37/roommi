"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ComponentProps } from "react";
import { searchLink } from "@/lib/explore-params";

export function SearchLink({ href, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const path = usePathname();
  const sp = useSearchParams();
  return <Link {...props} href={searchLink(href, Object.fromEntries(sp), href.startsWith("/listings/") ? path : undefined)} />;
}
