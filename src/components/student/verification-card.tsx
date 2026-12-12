import { getTranslations } from "next-intl/server";
import type { StudentVerification } from "@/lib/domain/types";
import { isConnected } from "@/lib/backend";
import { VerifiedStudentBadge } from "./verified-badge";

export async function VerificationCard({ verification, domains }: { verification: StudentVerification; domains: string[] }) {
  const t = await getTranslations();
  return (
    <div className="space-y-2">
      <VerifiedStudentBadge status={verification.status} />
      <p>{t(("student.verification.status." + verification.status) as "student.verification.status.none")}</p>
      <p className="text-sm text-muted-foreground">
        {isConnected ? t("account.verify", { domains: domains.join(", ") }) : t("account.demo")}
      </p>
    </div>
  );
}
