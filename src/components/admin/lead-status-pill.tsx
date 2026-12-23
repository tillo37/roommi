import { useTranslations } from "next-intl";
import type { LeadStatus } from "@/lib/domain/lead";
import { StatusPill } from "./admin-list";

const TONE = { new: "wait", contacted: "muted", viewing_sent: "muted", matched: "good", lease_signed: "good", lost: "bad" } as const;

export function LeadStatusPill({ status }: { status: LeadStatus }) {
  const t = useTranslations("leads.status");
  return <StatusPill tone={TONE[status]}>{t(status)}</StatusPill>;
}
