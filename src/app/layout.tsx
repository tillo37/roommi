import type { Metadata, Viewport } from "next";
import { Unbounded } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { Providers } from "@/components/layout/providers";

/** Display face for headings in Latin, Vietnamese and Cyrillic. Korean and Chinese fall back to Pretendard. */
const display = Unbounded({
  subsets: ["latin", "latin-ext", "vietnamese", "cyrillic", "cyrillic-ext"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL : "http://localhost:3000"),
  ),
  title: { default: "Roommi — homes for international students in Korea", template: "%s · Roommi" },
  description:
    "Find a home in Korea as a foreigner. Rent directly from landlords — campus commute estimates, viewing checklists and semester lease requests.",
  applicationName: "Roommi",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f8fb" },
    { media: "(prefers-color-scheme: dark)", color: "#070b16" },
  ],
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const t = await getTranslations("common");
  return (
    <html lang={locale} className={display.variable} suppressHydrationWarning>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
        >
          {t("skipToContent")}
        </a>
        {/*
          Not a <div> on purpose: browser extensions (e.g. Dark Reader) inject their own <div> into <body>
          before React hydrates. React 19 skips unexpected <body> children only when the tag differs, so a
          div here would be "matched" against the injected one and fail hydration.
        */}
        <roommi-app className="contents">
          <NextIntlClientProvider>
            <Providers>{children}</Providers>
          </NextIntlClientProvider>
        </roommi-app>
      </body>
    </html>
  );
}
