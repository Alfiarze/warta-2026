import Link from "next/link";
import { EVENT_TYPES, PLACES } from "@/lib/constants";
import type { EventRow } from "@/lib/data";
import { longDate } from "@/lib/format";

/** Mapa poglądowa: zakład, strefa 50 km i miejsca najbliższych wydarzeń. */
export default function MapView({ events }: { events: EventRow[] }) {
  const placed = new Map<string, number>();
  return (
    <div className="map-wrap">
      <div className="map">
        <svg viewBox="0 0 640 720" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mapa poglądowa: Cementownia Warta, strefa 50 km i miejsca wydarzeń">
          <rect width="640" height="720" fill="#F3F3F4" />
          <path d="M300 480 C285 440 268 400 252 350 C240 318 228 290 214 250 C200 210 196 175 178 135 C160 95 128 60 96 0" fill="none" stroke="#9fbbd9" strokeWidth="5" strokeLinecap="round" />
          <text x="160" y="96" fontSize="12" fill="#175EA4" fontStyle="italic">Warta</text>
          <ellipse cx="236" cy="308" rx="199" ry="152" fill="#82C63F" fillOpacity="0.16" stroke="#3f7a12" strokeWidth="1.5" strokeDasharray="6 6" />
          <text x="80" y="452" fontSize="13" fill="#2e5a0c" fontWeight="700">50 km: tu mieszkają ci, którzy zostają</text>
          <path d="M393 94 L236 308" fill="none" stroke="#175EA4" strokeWidth="2" strokeDasharray="3 7" />
          <path d="M527 670 L236 308" fill="none" stroke="#175EA4" strokeWidth="2" strokeDasharray="3 7" />
          <text x="306" y="236" fontSize="12" fill="#175EA4" transform="rotate(-54 306 236)">autokar na dzień otwarty</text>
          <g fill="#8c8f94" fontSize="12">
            {Object.entries(PLACES).filter(([n]) => !events.some((e) => e.place === n)).map(([n, p]) => (
              <g key={n}><circle cx={p.x} cy={p.y} r="3" /><text x={p.x + 7} y={p.y + 4}>{n}</text></g>
            ))}
          </g>
        </svg>
        {events.map((e) => {
          const p = PLACES[e.place] ?? PLACES["Trębaczew"];
          const t = EVENT_TYPES[e.type];
          const same = placed.get(e.place) ?? 0;
          placed.set(e.place, same + 1);
          const left = p.x > 470;
          return (
            <Link key={e.id} href={`/wydarzenia/${e.id}`} aria-label={`${e.title}, ${e.place}, ${longDate(e.date)}`} className={`pin${left ? " left" : ""}`}
              style={{ top: `calc(${(p.y / 720) * 100}% - 15px + ${same * 34}px)`, ...(left ? { right: `calc(${((640 - p.x) / 640) * 100}% - 15px)` } : { left: `calc(${(p.x / 640) * 100}% - 15px)` }) }}>
              <span className="marker" style={{ background: t.color, color: t.on }}>{e.date.slice(8, 10)}</span>
              <span className="tag">{same === 0 ? e.place : t.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
