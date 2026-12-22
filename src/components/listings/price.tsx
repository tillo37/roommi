import { useTranslations } from "next-intl";
import { Term } from "@/components/common/term";
import { formatManwon, formatWon, monthlyTotal } from "@/lib/domain/money";
import type { Listing } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

/** Show the recurring cost or the full deposit for a jeonse listing. */
export function PriceHeadline({ listing, className }: { listing: Listing; className?: string }) {
  const t = useTranslations("common");
  const isJeonse = listing.monthlyRent === 0;
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-1.5", className)}>
      {isJeonse ? (
        <>
          <Term k="jeonse" className="text-sm font-medium text-muted-foreground">
            {t("jeonse")}
          </Term>
          <span className="font-heading text-lg font-semibold tracking-tight">{formatWon(listing.deposit)}</span>
        </>
      ) : (
        <>
          <span className="text-sm font-medium text-muted-foreground">{t("monthlyTotal")}</span>
          <span className="font-heading text-lg font-semibold tracking-tight">{formatWon(monthlyTotal(listing))}</span>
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
          <Term k="monthlyRent">{t("rent")}</Term> {formatWon(listing.monthlyRent)} · <Term k="deposit">{t("deposit")}</Term>{" "}
          <span className="font-medium text-foreground">{listing.deposit === 0 ? t("noDeposit") : formatWon(listing.deposit)}</span>
        </span>
      )}
      <span>
        <Term k="maintenanceFee">{t("maintenance")}</Term>{" "}
        <span className="font-medium text-foreground">{listing.maintenanceFee === 0 ? "0" : formatWon(listing.maintenanceFee)}</span>
      </span>
    </p>
  );
}

export function MoneyWithHint({ krw }: { krw: number }) {
  return (
    <span>
      {formatWon(krw)} <span className="text-xs text-muted-foreground">({formatManwon(krw)})</span>
    </span>
  );
}
