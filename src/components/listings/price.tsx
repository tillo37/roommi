import { useTranslations } from "next-intl";
import { Term } from "@/components/common/term";
import { formatManwon, formatWonCompact } from "@/lib/domain/money";
import type { Listing } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

/** Headline price for a card: "월세 45만 /mo" or "전세 1억 5,000만". */
export function PriceHeadline({ listing, className }: { listing: Listing; className?: string }) {
  const t = useTranslations("common");
  const isJeonse = listing.monthlyRent === 0;
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-1.5 font-heading", className)}>
      {isJeonse ? (
        <>
          <Term k="jeonse" className="text-sm font-medium text-muted-foreground">전세</Term>
          <span className="text-xl font-bold tracking-tight">₩{formatManwon(listing.deposit)}</span>
        </>
      ) : (
        <>
          <Term k="monthlyRent" className="text-sm font-medium text-muted-foreground">월세</Term>
          <span className="text-xl font-bold tracking-tight">₩{formatManwon(listing.monthlyRent)}</span>
          <span className="text-sm text-muted-foreground">{t("perMonth")}</span>
        </>
      )}
    </p>
  );
}

/** Secondary line: deposit + maintenance fee. */
export function PriceSub({ listing }: { listing: Listing }) {
  const t = useTranslations("common");
  const isJeonse = listing.monthlyRent === 0;
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
      {!isJeonse && (
        <span>
          <Term k="deposit">보증금</Term>{" "}
          <span className="font-medium text-foreground">
            {listing.deposit === 0 ? t("noDeposit") : `₩${formatManwon(listing.deposit)}`}
          </span>
        </span>
      )}
      <span>
        <Term k="maintenanceFee">관리비</Term>{" "}
        <span className="font-medium text-foreground">
          {listing.maintenanceFee === 0 ? "0" : `₩${formatManwon(listing.maintenanceFee)}`}
        </span>
      </span>
    </p>
  );
}

export function MoneyWithHint({ krw }: { krw: number }) {
  return (
    <span>
      ₩{formatManwon(krw)} <span className="text-xs text-muted-foreground">({formatWonCompact(krw)})</span>
    </span>
  );
}
