"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Compare selection is a per-device convenience, so it lives in localStorage (max 3 ids). */
const KEY = "jip_compare";
const EVENT = "jip-compare-change";
export const MAX_COMPARE = 3;
const EMPTY: string[] = [];
let cache: { raw: string | null; ids: string[] } = { raw: null, ids: EMPTY };

function read(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === cache.raw) return cache.ids;
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const ids = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string").slice(0, MAX_COMPARE) : EMPTY;
    cache = { raw, ids };
    return ids;
  } catch {
    return EMPTY;
  }
}

function write(ids: string[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // storage unavailable (private mode) — selection just won't persist
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useCompare() {
  const ids = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = useCallback((id: string): "added" | "removed" | "full" => {
    const current = read();
    if (current.includes(id)) {
      write(current.filter((x) => x !== id));
      return "removed";
    }
    if (current.length >= MAX_COMPARE) return "full";
    write([...current, id]);
    return "added";
  }, []);
  const clear = useCallback(() => write([]), []);
  return { ids, toggle, clear };
}
