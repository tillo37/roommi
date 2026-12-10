"use client";

import L from "leaflet";
import { useEffect, useMemo } from "react";
import { AttributionControl, MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { MapProviderProps } from "./types";

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

function priceIcon(label: string, selected: boolean): L.DivIcon {
  const cls = selected
    ? "background:var(--primary);color:var(--primary-foreground);transform:scale(1.12);z-index:1000"
    : "background:var(--card);color:var(--card-foreground)";
  return L.divIcon({
    className: "jip-marker",
    html: `<span style="${cls};display:inline-block;white-space:nowrap;padding:4px 9px;border-radius:999px;font-weight:700;font-size:13px;box-shadow:0 2px 8px rgb(0 0 0 / .18);border:1px solid rgb(0 0 0 / .08);transition:transform .15s">${escapeHtml(label)}</span>`,
    iconSize: [0, 0],
    iconAnchor: [24, 14],
  });
}

const anchorIcon = L.divIcon({
  className: "jip-marker",
  html: `<span style="display:grid;place-items:center;width:30px;height:30px;border-radius:999px;background:#e11d48;color:white;font-size:15px;box-shadow:0 2px 8px rgb(0 0 0 / .25);border:2px solid white">★</span>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

function FitBounds({ points }: { points: Array<[number, number]> }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
    // Only on first render / when the set of points changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(points)]);
  return null;
}

function PanTo({ lat, lng }: { lat?: number; lng?: number }) {
  const map = useMap();
  useEffect(() => {
    if (lat !== undefined && lng !== undefined) map.panTo([lat, lng], { animate: true });
  }, [lat, lng, map]);
  return null;
}

function DeselectOnMapClick({ onDeselect }: { onDeselect?: () => void }) {
  useMapEvents({ click: () => onDeselect?.() });
  return null;
}

export default function LeafletMap({
  center,
  zoom,
  markers,
  selectedId,
  onSelect,
  onDeselect,
  anchor,
  fitToMarkers,
  className,
  interactive = true,
}: MapProviderProps) {
  const points = useMemo(() => markers.map((m) => [m.lat, m.lng] as [number, number]), [markers]);
  const selected = markers.find((m) => m.id === selectedId);
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={zoom}
      className={className}
      scrollWheelZoom={interactive}
      dragging={interactive}
      zoomControl={interactive}
      attributionControl={false}
    >
      {/* OSM's tile licence requires the credit; drop Leaflet's own prefix and keep it small. */}
      <AttributionControl position="bottomright" prefix={false} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {fitToMarkers && <FitBounds points={anchor ? [...points, [anchor.lat, anchor.lng]] : points} />}
      <PanTo lat={selected?.lat} lng={selected?.lng} />
      <DeselectOnMapClick onDeselect={onDeselect} />
      {anchor && <Marker position={[anchor.lat, anchor.lng]} icon={anchorIcon} title={anchor.label} keyboard={false} />}
      {markers.map((m) => (
        <Marker
          key={m.id}
          position={[m.lat, m.lng]}
          icon={priceIcon(m.label, m.id === selectedId)}
          title={m.title}
          alt={m.title}
          zIndexOffset={m.id === selectedId ? 1000 : 0}
          eventHandlers={{ click: () => onSelect?.(m.id) }}
        />
      ))}
    </MapContainer>
  );
}
