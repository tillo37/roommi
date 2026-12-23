import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { isConnected } from "@/lib/backend";
import { dateText } from "@/lib/date-text";
import { handoverOptions, type Takeover } from "@/lib/domain/takeover";
import type { Lease, RentPayment } from "@/lib/domain/types";
import { PostTakeover, StopTakeover } from "./takeover-controls";

/** On the lease page: the tenant looks for someone to finish the lease, and the landlord sees that they do. */
export async function TakeoverPanel({
  lease,
  payments,
  takeover,
  side,
  today,
}: {
  lease: Lease;
  payments: RentPayment[];
  takeover: Takeover | null;
  side: "tenant" | "landlord";
  today: string;
}) {
  if (side === "landlord" && !takeover) return null;
  const [t, locale] = [await getTranslations("takeover"), await getLocale()];
  const day = (iso: string) => dateText(locale, new Date(`${iso}T00:00:00+09:00`), { year: "numeric", month: "short", day: "numeric" });
  const options = handoverOptions(lease, payments, today);
  const expired = takeover?.status === "open" && takeover.handover < today;
  return (
    <section aria-labelledby="takeover" className="space-y-4 rounded-3xl border bg-card p-5">
      <div className="space-y-1">
        <h2 id="takeover" className="font-heading text-lg font-bold">
          {side === "tenant" ? t("leaving") : t("tag")}
        </h2>
        <p className="text-sm text-pretty text-muted-foreground">
          {takeover?.status === "done"
            ? t("done", { date: day(lease.endDate) })
            : expired
              ? t("expired", { date: day(takeover.handover) })
              : takeover
                ? t(side === "tenant" ? "looking" : "landlordLooking", { date: day(takeover.handover) })
                : options.length
                  ? t("leavingText")
                  : t("noDates")}
        </p>
      </div>
      {side === "tenant" && takeover?.status === "open" && (
        <div className="flex flex-wrap gap-2">
          {!expired && (
            <Link href={`/takeovers/${takeover.id}`} className={buttonVariants({ className: "h-11 px-5" })}>
              {t("seeOffer")}
            </Link>
          )}
          <StopTakeover id={takeover.id} />
        </div>
      )}
      {side === "tenant" && !takeover && options.length > 0 && (
        <>
          <PostTakeover leaseId={lease.id} options={options} uploads={isConnected} />
          <p className="text-xs text-pretty text-muted-foreground">{t("legalNote")}</p>
        </>
      )}
    </section>
  );
}
