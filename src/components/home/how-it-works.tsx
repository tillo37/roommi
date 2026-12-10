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
    <section aria-labelledby="how-title" className="reveal space-y-4 rounded-3xl border bg-card p-5 shadow-xs md:p-8">
      <h2 id="how-title" className="font-heading text-xl font-bold md:text-2xl">{t("title")}</h2>
      <ol className="grid gap-3 sm:grid-cols-3">
        {STEPS.map(({ key, Icon }, i) => (
          <li key={key} className="flex gap-3 rounded-2xl bg-background p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
              <Icon className="size-5" aria-hidden />
            </span>
            <div>
              <p className="font-semibold">
                <span className="mr-1 text-primary">{i + 1}.</span>
                {t(`${key}.title`)}
              </p>
              <p className="text-sm text-muted-foreground">{t(`${key}.text`)}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
