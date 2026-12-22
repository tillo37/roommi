import { Search } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Params = Record<string, string | string[] | undefined>;

/** Reads `?filter=` and `?q=`. An unknown filter falls back to "all". */
export function readListParams<F extends string>(params: Params, filters: readonly F[]): { filter: F | "all"; q: string } {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const filter = filters.find((f) => f === one(params.filter)) ?? "all";
  return { filter, q: one(params.q).trim().slice(0, 80) };
}

export function matchesQuery(q: string, ...fields: string[]): boolean {
  return fields.join(" ").toLowerCase().includes(q.toLowerCase());
}

/** Page heading, filter tabs with counts, search box and the rows. All state lives in the URL. */
export async function AdminList({
  title,
  hint,
  path,
  filter,
  q,
  filters,
  children,
  empty,
}: {
  title: string;
  hint?: string;
  path: string;
  filter: string;
  q: string;
  filters: Array<{ id: string; label: string; count: number }>;
  children: ReactNode;
  empty: boolean;
}) {
  const t = await getTranslations("admin");
  const href = (id: string) => {
    const params = new URLSearchParams({ ...(id !== "all" ? { filter: id } : {}), ...(q ? { q } : {}) }).toString();
    return params ? `${path}?${params}` : path;
  };
  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-heading text-2xl font-bold">{title}</h1>
        {hint && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{hint}</p>}
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label={title} className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <Link
              key={f.id}
              href={href(f.id)}
              aria-current={f.id === filter ? "page" : undefined}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium",
                f.id === filter ? "border-primary bg-accent text-accent-foreground" : "bg-card hover:bg-muted",
              )}
            >
              {f.label}
              <span className="text-xs text-muted-foreground tabular-nums">{f.count}</span>
            </Link>
          ))}
        </nav>
        <form action={path} role="search" className="flex w-full gap-2 sm:w-72">
          {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
          <Input
            key={q}
            type="search"
            name="q"
            defaultValue={q}
            maxLength={80}
            aria-label={t("search")}
            placeholder={t("search")}
            className="h-10 bg-card"
          />
          <Button type="submit" variant="outline" className="h-10 px-3" aria-label={t("search")}>
            <Search aria-hidden />
          </Button>
        </form>
      </div>
      {empty ? (
        <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("none")}</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card">{children}</ul>
      )}
    </div>
  );
}

const TONES = {
  good: "bg-success/10 text-success",
  wait: "bg-warning/10 text-warning",
  bad: "bg-destructive/10 text-destructive",
  muted: "bg-muted text-muted-foreground",
};

export function StatusPill({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-semibold", TONES[tone])}>{children}</span>;
}
