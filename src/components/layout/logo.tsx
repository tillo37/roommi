import { isConnected } from "@/lib/backend";
import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 rounded-lg font-heading text-lg font-bold tracking-tight">
      <span aria-hidden className="grid size-8 place-items-center rounded-xl bg-primary text-[15px] text-primary-foreground shadow-sm">
        R
      </span>
      <span>Roommi</span>
      {!isConnected && <span className="rounded-full bg-accent px-2 py-1 text-[10px] uppercase tracking-wide text-primary">Demo</span>}
    </Link>
  );
}
