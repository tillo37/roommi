import { LeaseView } from "@/components/lease/lease-view";

export default async function LandlordLeasePage({ params }: { params: Promise<{ id: string }> }) {
  return <LeaseView leaseId={(await params).id} />;
}
