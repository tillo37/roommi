import { isConnected } from "@/lib/backend";
import { getTranslations } from "next-intl/server";
import { NewListingForm } from "@/components/landlord/new-listing-form";

export async function generateMetadata() {
  const t = await getTranslations("landlord.form");
  return { title: t("title") };
}

export default function NewListingPage() {
  return <NewListingForm connected={isConnected} />;
}
