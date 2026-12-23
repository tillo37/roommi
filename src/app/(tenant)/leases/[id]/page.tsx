import { ChevronRight, Truck } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LeaseView } from "@/components/lease/lease-view";

export default async function TenantLeasePage({ params }: { params: Promise<{ id: string }> }) {
  const t = await getTranslations("moving");
  return (
    <div className="space-y-6">
      <LeaseView leaseId={(await params).id} />
      <Link
        href="/moving"
        className="mx-auto flex max-w-2xl items-center gap-3 rounded-2xl border bg-card p-4 font-medium hover:bg-muted/50"
      >
        <Truck className="size-5 text-primary" aria-hidden />
        <span className="flex-1">{t("promo")}</span>
        <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
      </Link>
    </div>
  );
}
