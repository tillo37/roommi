"use client";

import { FileUp, Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { submitVerificationDocument, verifyByUniversityEmail } from "@/app/student-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { StudentVerification } from "@/lib/domain/types";
import { VerifiedStudentBadge } from "./verified-badge";

export function VerificationCard({ verification, domains }: { verification: StudentVerification; domains: string[] }) {
  const t = useTranslations("student.verification");
  const [pending, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const onResult = (res: Awaited<ReturnType<typeof verifyByUniversityEmail>>) => {
    if (res.ok) toast.success(t(res.status === "verified" ? "verifiedNow" : "submitted"));
    else toast.error(t(`errors.${res.error}`));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{t(`status.${verification.status}`)}</span>
        <VerifiedStudentBadge status={verification.status} />
      </div>
      {verification.status === "verified" ? (
        <p className="text-sm text-muted-foreground">{t("verifiedHint")}</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{t("why")}</p>
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              startTransition(async () => onResult(await verifyByUniversityEmail(email)));
            }}
          >
            <Label htmlFor="uniEmail" className="flex items-center gap-1.5">
              <Mail className="size-4" aria-hidden />
              {t("emailLabel")}
            </Label>
            <div className="flex gap-2">
              <Input id="uniEmail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={`name@${domains[0] ?? "university.ac.kr"}`} className="h-11" />
              <Button type="submit" className="h-11 rounded-xl" disabled={pending || !email}>{t("emailSubmit")}</Button>
            </div>
            <p className="text-xs text-muted-foreground">{t("emailHint", { domains: domains.join(", ") })}</p>
          </form>
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              startTransition(async () => {
                onResult(await submitVerificationDocument(fd));
                if (fileRef.current) fileRef.current.value = "";
              });
            }}
          >
            <Label htmlFor="document" className="flex items-center gap-1.5">
              <FileUp className="size-4" aria-hidden />
              {t("documentLabel")}
            </Label>
            <div className="flex gap-2">
              <Input ref={fileRef} id="document" name="document" type="file" accept="application/pdf,image/jpeg,image/png,image/heic" className="h-11 pt-2" required />
              <Button type="submit" variant="outline" className="h-11 rounded-xl" disabled={pending}>{t("documentSubmit")}</Button>
            </div>
            <p className="text-xs text-muted-foreground">{t("documentHint")}</p>
          </form>
          {verification.status === "pending" && verification.documentName && (
            <p className="text-sm">{t("pendingDoc", { name: verification.documentName })}</p>
          )}
        </>
      )}
    </div>
  );
}
