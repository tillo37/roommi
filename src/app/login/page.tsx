import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { isConnected } from "@/lib/backend";
import { authenticate } from "../account-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LanguageSwitcher } from "@/components/layout/language-switcher";

export default async function Login({ searchParams }: { searchParams: Promise<{ confirm?: string; error?: string; join?: string }> }) {
  if (!isConnected) redirect("/");
  const t = await getTranslations();
  const { confirm, error, join } = await searchParams;
  return (
    <main id="main" className="grid min-h-dvh place-items-center p-4">
      <form action={authenticate} className="w-full max-w-md space-y-5 rounded-3xl border bg-card p-7 shadow-sm">
        <div className="flex justify-between items-center">
          <h1 className="font-heading text-3xl font-bold">Roommi</h1>
          <LanguageSwitcher />
        </div>
        <p className="text-muted-foreground">{t("common.tagline")}</p>
        {error && (
          <p role="alert">
            {t("common.error")} {t("common.retry")}
          </p>
        )}
        {confirm && <p role="status">{t("account.confirm")}</p>}
        <label className="block">
          Email
          <Input type="email" name="email" autoComplete="email" required />
        </label>
        <label className="block">
          {t("account.password")}
          <Input type="password" name="password" minLength={8} autoComplete={join ? "new-password" : "current-password"} required />
        </label>
        {join ? (
          <>
            <label className="block">
              {t("onboarding.name")}
              <Input name="name" required maxLength={80} />
            </label>
            <select className="w-full rounded-xl border bg-card p-3" name="role" aria-label={t("onboarding.title")}>
              <option value="tenant">{t("onboarding.student")}</option>
              <option value="landlord">{t("onboarding.landlord")}</option>
            </select>
          </>
        ) : (
          <>
            <input type="hidden" name="name" value="" />
            <input type="hidden" name="role" value="tenant" />
          </>
        )}
        <Button name="intent" value={join ? "register" : "login"} type="submit" className="w-full h-12">
          {t(join ? "onboarding.create" : "account.login")}
        </Button>
        {process.env.ENABLE_GOOGLE === "true" && process.env.SITE_URL && (
          <Button variant="outline" formNoValidate name="intent" value="google" type="submit" className="w-full h-12">
            Google · {t("onboarding.student")}
          </Button>
        )}
        <a href={join ? "/login" : "/login?join=1"} className="block text-center text-primary underline">
          {t(join ? "account.login" : "onboarding.create")}
        </a>
      </form>
    </main>
  );
}
