"use client";

import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { setListingStatus } from "@/app/actions";
import { Button } from "@/components/ui/button";
import type { ListingStatus } from "@/lib/domain/types";

export function ListingStatusToggle({ listingId, status }: { listingId: string; status: ListingStatus }) {
  const t = useTranslations("landlord");
  const [pending, startTransition] = useTransition();
  const published = status === "published";
  return (
    <Button
      variant={published ? "outline" : "default"}
      size="sm"
      className="h-9 px-3"
      disabled={pending}
      onClick={() => startTransition(() => setListingStatus(listingId, published ? "draft" : "published"))}
    >
      {published ? t("unpublish") : t("publish")}
    </Button>
  );
}
