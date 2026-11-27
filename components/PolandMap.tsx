"use client";

import { CITIES, PLANT } from "@/lib/mock";
import { BORDER_PATH, KM50, MAP_H, MAP_W, project } from "@/lib/poland";

export type Marker = { key: string; lat: number; lon: number; r: number; color: string; label?: string; title: string; on?: boolean };

/** Mapa Polski z zakładem, strefą 50 km i znacznikami miast (port z wersji Janusza). */
export default function PolandMap({ markers, label, onPick, zoom }: { markers: Marker[]; label: string; onPick?: (key: string) => void; zoom?: boolean }) {
  const pp = project(PLANT.lat, PLANT.lon);
  const sorted = [...markers].sort((a, b) => Number(!!a.on) - Number(!!b.on) || b.r - a.r);
  // Przybliżenie na region: południowa część województwa łódzkiego, Śląsk i Małopolska.
  const vb = zoom ? `${pp.x - 150} ${pp.y - 150} 330 300` : `0 0 ${MAP_W} ${MAP_H}`;
  const s = zoom ? 0.5 : 1;
  return (
    <svg viewBox={vb} role="img" aria-label={label} className="plmap">
      <path d={BORDER_PATH} className="pl-border" strokeWidth={1.5 * s} />
      {Object.values(CITIES).map((c, i) => {
        const { x, y } = project(c.lat, c.lon);
        return <circle key={i} cx={x} cy={y} r={1.8 * s} className="pl-city" />;
      })}
      <circle cx={pp.x} cy={pp.y} r={KM50} className="pl-zone" strokeWidth={1.2 * s} />
      <text x={pp.x - KM50 + 4 * s} y={pp.y + KM50 + 12 * s} fontSize={10 * s} className="pl-zone-t">50 km</text>
      {sorted.map((m) => {
        const { x, y } = project(m.lat, m.lon);
        return (
          <g key={m.key} className={onPick ? "pl-m click" : "pl-m"} onClick={() => onPick?.(m.key)}>
            <title>{m.title}</title>
            <circle cx={x} cy={y} r={m.r * s} fill={m.color} fillOpacity={0.8} stroke="#fff" strokeWidth={(m.on ? 3 : 1.5) * s} />
            {m.on && <circle cx={x} cy={y} r={(m.r + 4) * s} fill="none" stroke={m.color} strokeWidth={2 * s} />}
            {m.label && <text x={x + (m.r + 4) * s} y={y + 4 * s} fontSize={11.5 * s} className="pl-label">{m.label}</text>}
          </g>
        );
      })}
      <rect x={pp.x - 5 * s} y={pp.y - 5 * s} width={10 * s} height={10 * s} className="pl-plant" transform={`rotate(45 ${pp.x} ${pp.y})`} />
      <text x={pp.x + 9 * s} y={pp.y + 4 * s} fontSize={11 * s} className="pl-plant-t">Warta</text>
    </svg>
  );
}
