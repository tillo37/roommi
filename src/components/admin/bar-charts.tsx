/** One series each, so there's no legend. Every bar carries its value as text. */

export function WeeklyBars({ label, weeks }: { label: string; weeks: Array<{ key: string; tick: string; name: string; count: number }> }) {
  const max = Math.max(1, ...weeks.map((w) => w.count));
  return (
    <ol aria-label={label} className="grid h-44 auto-cols-fr grid-flow-col">
      {weeks.map((w) => (
        <li
          key={w.key}
          tabIndex={0}
          className="group relative flex min-w-0 flex-col items-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="sr-only">
            {w.name}: {w.count}
          </span>
          <span
            aria-hidden
            className="pointer-events-none absolute top-0 left-1/2 z-10 hidden -translate-x-1/2 rounded-lg border bg-popover px-2 py-1 text-xs whitespace-nowrap shadow-md group-first:left-0 group-first:translate-x-0 group-last:right-0 group-last:left-auto group-last:translate-x-0 group-hover:block group-focus-visible:block"
          >
            {w.name}: <strong>{w.count}</strong>
          </span>
          <span aria-hidden className="flex w-full flex-1 flex-col items-center justify-end border-b px-1">
            <span className="text-xs font-semibold tabular-nums">{w.count || ""}</span>
            <span
              className="w-full max-w-6 rounded-t-[4px] bg-primary transition-opacity group-hover:opacity-80"
              style={{ height: `${(w.count / max) * 75}%` }}
            />
          </span>
          <span aria-hidden className="pt-1.5 text-[11px] whitespace-nowrap text-muted-foreground tabular-nums">
            {w.tick}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function RankedBars({
  label,
  rows,
  empty,
}: {
  label: string;
  rows: Array<{ id: string; name: string; count: number }>;
  empty: string;
}) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.count));
  return (
    <ol aria-label={label} className="space-y-3">
      {rows.map((r) => (
        <li key={r.id} className="space-y-1">
          <div className="flex justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{r.name}</span>
            <span className="font-semibold tabular-nums">{r.count}</span>
          </div>
          <div aria-hidden className="h-2 rounded-r-[4px] bg-primary" style={{ width: `${(r.count / max) * 100}%` }} />
        </li>
      ))}
    </ol>
  );
}
