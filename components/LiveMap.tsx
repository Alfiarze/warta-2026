"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { useEffect, useRef } from "react";
import { PLANT } from "@/lib/mock";

export type MapMarker = { key: string; lat: number; lon: number; value: number; color: string; label?: string; on?: boolean };

const VIEW = { polska: { c: [52.05, 19.2] as [number, number], z: 6.25 }, region: { c: [51.0, 19.1] as [number, number], z: 8 } };

/** Prawdziwa mapa (kafelki OpenStreetMap / CARTO) z zakładem, strefą 50 km i bąblami miast. */
export default function LiveMap({ markers, onPick, view }: { markers: MapMarker[]; onPick: (key: string) => void; view: "polska" | "region" }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const layer = useRef<Leaflet.LayerGroup | null>(null);
  const lib = useRef<typeof Leaflet | null>(null);
  const pick = useRef(onPick);
  pick.current = onPick;

  useEffect(() => {
    let alive = true;
    import("leaflet").then((mod) => {
      const L = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as typeof Leaflet);
      if (!alive || !el.current || map.current) return;
      lib.current = L;
      const m = L.map(el.current, { scrollWheelZoom: false, zoomControl: false, attributionControl: true, zoomSnap: 0.25 }).setView(VIEW[view].c, VIEW[view].z);
      L.control.zoom({ position: "bottomright" }).addTo(m);
      m.attributionControl.setPrefix(false);
      L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
        subdomains: "abcd", maxZoom: 18, attribution: "© OpenStreetMap · © CARTO",
      }).addTo(m);
      L.circle([PLANT.lat, PLANT.lon], { radius: 50000, color: "#2e5a0c", weight: 1.5, dashArray: "6 6", fillColor: "#82c63f", fillOpacity: 0.12, interactive: false }).addTo(m);
      L.marker([PLANT.lat, PLANT.lon], {
        icon: L.divIcon({ className: "lm-plant", html: "<i></i><span>Warta</span>", iconSize: [18, 18], iconAnchor: [9, 9] }),
        zIndexOffset: 1000, keyboard: false,
      }).addTo(m);
      layer.current = L.layerGroup().addTo(m);
      map.current = m;
      draw();
    });
    return () => { alive = false; map.current?.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draw = () => {
    const L = lib.current, g = layer.current;
    if (!L || !g) return;
    g.clearLayers();
    [...markers].sort((a, b) => Number(!!a.on) - Number(!!b.on) || b.value - a.value).forEach((mk) => {
      const d = Math.round(22 + 9 * Math.sqrt(mk.value));
      const icon = L.divIcon({
        className: "lm-b-wrap",
        html: `<span class="lm-b${mk.on ? " on" : ""}" style="--c:${mk.color};width:${d}px;height:${d}px">${mk.value}</span>${mk.label ? `<span class="lm-l">${mk.label}</span>` : ""}`,
        iconSize: [d, d], iconAnchor: [d / 2, d / 2],
      });
      L.marker([mk.lat, mk.lon], { icon, title: `${mk.key}: ${mk.value}`, zIndexOffset: mk.on ? 900 : mk.value }).on("click", () => pick.current(mk.key)).addTo(g);
    });
  };

  useEffect(draw, [markers]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { map.current?.flyTo(VIEW[view].c, VIEW[view].z, { duration: 0.6 }); }, [view]);

  return <div ref={el} className="lmap" role="region" aria-label="Mapa Polski z miastami" />;
}

/** Mapa Google (osadzona, bez klucza API) dla jednego miejsca. */
export function GoogleMap({ q, zoom = 11, title }: { q: string; zoom?: number; title: string }) {
  return (
    <iframe className="gmap" title={title} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
      src={`https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=${zoom}&hl=pl&output=embed`} />
  );
}
