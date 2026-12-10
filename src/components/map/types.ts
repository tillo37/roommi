import type { LatLng } from "@/lib/domain/geo";

/**
 * Map provider seam. `LeafletMap` (OpenStreetMap, no key) is the default; a Kakao Maps or
 * Naver Maps component only has to accept these props (see `map-view.tsx` to register it).
 */
export interface MapMarker extends LatLng {
  id: string;
  /** Short text drawn on the pin, e.g. "45만". */
  label: string;
  /** Accessible name for the marker. */
  title: string;
}

export interface MapProviderProps {
  center: LatLng;
  zoom: number;
  markers: MapMarker[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** Click on empty map: clear the selection. */
  onDeselect?: () => void;
  /** Optional reference point (e.g. the tenant's university). */
  anchor?: (LatLng & { label: string }) | null;
  /** Fit the viewport to all markers on first render. */
  fitToMarkers?: boolean;
  className?: string;
  interactive?: boolean;
}

export type MapProviderName = "leaflet" | "kakao" | "naver";
