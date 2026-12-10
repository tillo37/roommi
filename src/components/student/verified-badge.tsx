import { BadgeCheck, Clock } from "lucide-react";
import { useTranslations } from "next-intl";
import type { VerificationStatus } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

/** "Verified student" badge shown to landlords (and on the student's own profile). */
export function VerifiedStudentBadge({ status, className }: { status: VerificationStatus; className?: string }) {
  const t = useTranslations("student.verification");
  if (status !== "verified" && status !== "pending") return null;
  const verified = status === "verified";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
        verified ? "bg-success/10 text-success" : "bg-muted text-muted-foreground",
        className,
      )}
    >
      {verified ? <BadgeCheck className="size-3.5" aria-hidden /> : <Clock className="size-3.5" aria-hidden />}
      {verified ? t("badge") : t("badgePending")}
    </span>
  );
}

export function VerifiedLandlordBadge({ className }: { className?: string }) {
  const t = useTranslations("listing");
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success", className)}>
      <BadgeCheck className="size-3.5" aria-hidden />
      {t("verifiedLandlord")}
    </span>
  );
}
