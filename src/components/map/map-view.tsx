"use client";

import dynamic from "next/dynamic";
import type { MapProviderName, MapProviderProps } from "./types";

const Loading = () => <div className="size-full animate-pulse rounded-[inherit] bg-muted" />;

/** Leaflet touches `window`, so providers load client-side only. */
const PROVIDERS: Record<MapProviderName, React.ComponentType<MapProviderProps>> = {
  leaflet: dynamic(() => import("./leaflet-map"), { ssr: false, loading: Loading }),
  // TODO(maps): implement Kakao/Naver providers with the same props (needs NEXT_PUBLIC_KAKAO_MAP_KEY etc.).
  kakao: dynamic(() => import("./leaflet-map"), { ssr: false, loading: Loading }),
  naver: dynamic(() => import("./leaflet-map"), { ssr: false, loading: Loading }),
};

const configured = (process.env.NEXT_PUBLIC_MAP_PROVIDER ?? "leaflet") as MapProviderName;

export function MapView(props: MapProviderProps) {
  const Provider = PROVIDERS[configured] ?? PROVIDERS.leaflet;
  return <Provider {...props} />;
}
