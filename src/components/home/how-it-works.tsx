import { KeyRound, MessagesSquare, School } from "lucide-react";
import { getTranslations } from "next-intl/server";

const STEPS = [
  { key: "find", Icon: School },
  { key: "chat", Icon: MessagesSquare },
  { key: "move", Icon: KeyRound },
] as const;

export async function HowItWorks() {
  const t = await getTranslations("home.how");
  return (
    <section aria-labelledby="how-title" className="reveal space-y-6">
      <h2 id="how-title" className="font-heading text-xl font-bold tracking-tight md:text-2xl">
        {t("title")}
      </h2>
      <ol className="relative grid gap-6 sm:grid-cols-3 sm:gap-8">
        {/* The three steps happen in order, so they sit on one line. */}
        <span
          aria-hidden
          className="reveal-line absolute top-6 right-[calc((100%-4rem)/3-1.5rem)] left-6 hidden h-0.5 rounded-full bg-gradient-to-r from-primary to-signal sm:block"
        />
        {STEPS.map(({ key, Icon }) => (
          <li key={key} className="relative flex gap-4 sm:flex-col">
            <span className="grid size-12 shrink-0 place-items-center rounded-full border bg-card text-primary shadow-[0_0_0_6px_var(--background)]">
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="max-w-xs">
              <p className="font-semibold">{t(`${key}.title`)}</p>
              <p className="mt-1 text-sm text-pretty text-muted-foreground">{t(`${key}.text`)}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
