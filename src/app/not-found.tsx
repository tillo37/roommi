import Link from "next/link";
import { getTranslations } from "next-intl/server";
export default async function NotFound() {
  const t = await getTranslations();
  return (
    <main className="mx-auto max-w-lg p-10 text-center">
      <h1 className="text-2xl font-bold">404 · {t("account.missing")}</h1>
      <Link className="mt-6 block underline" href="/">
        {t("nav.explore")}
      </Link>
    </main>
  );
}
