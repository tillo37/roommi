import { ArrowRight, MessageCircleHeart } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";

/** For visitors who would rather have the team search for them. */
export async function ConciergeBand() {
  const t = await getTranslations("concierge");
  return (
    <section
      aria-labelledby="concierge-title"
      className="reveal glass flex flex-col gap-5 rounded-[2rem] border p-6 md:flex-row md:items-center md:p-8"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-signal/15 text-signal">
        <MessageCircleHeart className="size-6" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 id="concierge-title" className="font-heading text-xl font-bold tracking-tight text-balance md:text-2xl">
          {t("bandTitle")}
        </h2>
        <p className="mt-1.5 max-w-xl text-pretty text-muted-foreground">{t("subtitle")}</p>
      </div>
      <Link href="/find" className={buttonVariants({ className: "h-12 shrink-0 self-start rounded-full px-6 text-base md:self-center" })}>
        {t("title")}
        <ArrowRight aria-hidden />
      </Link>
    </section>
  );
}
