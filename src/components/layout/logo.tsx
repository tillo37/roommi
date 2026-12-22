import { isConnected } from "@/lib/backend";
import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-1.5 rounded-lg sm:gap-2 font-heading text-lg font-bold tracking-tight">
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-xl bg-primary text-[15px] text-primary-foreground shadow-[0_0_22px_-4px_var(--glow)]"
      >
        R
      </span>
      <span className="max-sm:text-base">Roommi</span>
      {!isConnected && (
        <span className="rounded-full bg-accent px-2 py-1 font-sans text-[10px] uppercase tracking-wide text-primary">Demo</span>
      )}
    </Link>
  );
}
