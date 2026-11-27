import Link from "next/link";
import { BORDER_PATH, KM50, MAP_H, MAP_W, PLANT, project } from "@/lib/places";
import type { Place } from "@/lib/data";

export type Marker = {
  key: string;
  lat: number;
  lon: number;
  r: number;
  color: string;
  ink?: string;
  text?: string;
  label?: string;
  title: string;
  href?: string;
  on?: boolean;
};

/** Mapa poglądowa Polski z zakładem, strefą 50 km i znacznikami. */
export default function PolandMap({ markers, places, label }: { markers: Marker[]; places: Place[]; label: string }) {
  const plant = places.find((p) => p.name === PLANT);
  const pp = plant ? project(plant.lat, plant.lon) : null;
  const sorted = [...markers].sort((a, b) => Number(!!a.on) - Number(!!b.on) || b.r - a.r);

  return (
    <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} role="img" aria-label={label} style={{ width: "100%", height: "auto", display: "block", maxWidth: 760, margin: "0 auto" }}>
      <path d={BORDER_PATH} fill="#F3F3F4" stroke="#C2C6CE" strokeWidth="1.5" strokeLinejoin="round" />
      {places.map((p) => {
        const { x, y } = project(p.lat, p.lon);
        return <circle key={p.name} cx={x} cy={y} r={1.6} fill="#b9c0cb" />;
      })}
      {pp && (
        <g>
          <ellipse cx={pp.x} cy={pp.y} rx={KM50} ry={KM50} fill="#82C63F" fillOpacity="0.16" stroke="#3f7a12" strokeDasharray="4 4" />
          <rect x={pp.x - 5} y={pp.y - 5} width="10" height="10" fill="#04243E" transform={`rotate(45 ${pp.x} ${pp.y})`} />
          <text x={pp.x + 9} y={pp.y + 22} fontSize="11" fontWeight="700" fill="#04243E">Warta</text>
        </g>
      )}
      {sorted.map((m) => {
        const { x, y } = project(m.lat, m.lon);
        const body = (
          <g>
            <title>{m.title}</title>
            <circle cx={x} cy={y} r={m.r} fill={m.color} fillOpacity={m.text ? 1 : 0.78} stroke="#fff" strokeWidth={m.on ? 3 : 1.5} />
            {m.on && <circle cx={x} cy={y} r={m.r + 4} fill="none" stroke={m.color} strokeWidth="2" />}
            {m.text && (
              <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill={m.ink ?? "#fff"}>{m.text}</text>
            )}
            {m.label && (
              <text x={x + m.r + 4} y={y + 4} fontSize="11.5" fontWeight="600" fill="#101828" stroke="#fff" strokeWidth="3" paintOrder="stroke">{m.label}</text>
            )}
          </g>
        );
        return m.href ? (
          <Link key={m.key} href={m.href} scroll={false} aria-label={m.title}>{body}</Link>
        ) : (
          <g key={m.key}>{body}</g>
        );
      })}
    </svg>
  );
}
