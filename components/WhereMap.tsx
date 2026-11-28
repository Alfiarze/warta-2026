"use client";

import { useState } from "react";
import { CITIES, EVENTS, PLANT, UNIS, cohort, fits, kmBetween, shortDate, type Position } from "@/lib/mock";
import { taskRequest, useAutoDraft } from "@/lib/ai";
import { useStore } from "@/lib/store";

const X = (lon: number) => (lon - 18.2) * 69.6;
/** Przesunięcia etykiet, żeby bliskie miejscowości na siebie nie nachodziły. */
const LABEL: Record<string, [number, number]> = { "Działoszyn": [-28, -2], "Pajęczno": [4, 6], "Trębaczew": [5, 7] };
const Y = (lat: number) => (52.0 - lat) * 111.2;

type Season = "rok" | "dom";

/** „Gdzie szukać” następcy do luki: gdzie studiują pasujący ludzie z regionu (rok akademicki) i skąd pochodzą (święta, wakacje). */
export default function WhereMap({ pos, year, onClose }: { pos: Position; year: number; onClose: () => void }) {
  const { people, addTask, say, openProfile } = useStore();
  const autoDraft = useAutoDraft();
  const [season, setSeason] = useState<Season>("rok");
  const [planned, setPlanned] = useState<Set<string>>(new Set());
  const match = people.filter((p) => !p.slot && fits(p, pos) && p.grad <= year);
  const cityOf = (p: (typeof people)[number]) => (season === "rok" ? UNIS[p.school]?.city ?? p.home : p.home);
  const counts = new Map<string, typeof match>();
  for (const p of match) counts.set(cityOf(p), [...(counts.get(cityOf(p)) ?? []), p]);
  const ranking = [...counts.entries()].sort((a, b) => b[1].length - a[1].length);
  const young = year - 2026 >= 5;

  const tip = (city: string, n: number) => {
    if (season === "rok") {
      const uni = Object.entries(UNIS).find(([, u]) => u.city === city);
      return uni ? `${uni[0]}: konkurs „${uni[1].contest}”, ${uni[1].when}. Prowadzący: ${uni[1].lead}.` : `Prelekcja w ${city}.`;
    }
    const near = ranking.filter(([c]) => c !== city && kmBetween(CITIES[c] ?? PLANT, CITIES[city] ?? PLANT) <= 30).map(([c]) => c);
    return `${n === 1 ? "Osoba wraca" : "Osoby wracają"} tu na święta: zaproś na Święta w domu i autokar.${near.length ? ` Przy okazji: ${near.join(", ")}.` : ""}`;
  };
  const plan = (city: string) => {
    setPlanned(new Set(planned).add(`${season}-${city}`));
    const t = { person: "", pos: pos.id, slot: undefined, due: season === "rok" ? "marzec" : "grudzień", kind: "Wyjazd",
      why: `${counts.get(city)?.length ?? 0} pasujących osób: ${season === "rok" ? "studiują" : "pochodzą"} w ${city}.`,
      action: season === "rok" ? `Prelekcja i konkurs: ${city}` : `Święta w domu: ${city}`, channel: "E-mail" as const,
      message: season === "rok" ? `Dzień dobry, proponujemy prelekcję i zadanie konkursowe dla studentów (${pos.fields.join(", ")}) w marcu. Kadry Cementowni Warta.` : `Cześć! 23.12 robimy „Święta w domu” w Wieluniu, autokar z Łodzi 19.12. Wpadniesz? Kadry Warty.` };
    const id = addTask(t);
    const uni = Object.values(UNIS).find((u) => u.city === city);
    const who = counts.get(city) ?? [];
    autoDraft(id, {
      ...taskRequest({ ...t, id }, undefined, [pos], { current: t.message, instruction: "Napisz tę wiadomość od nowa, konkretnie pod to miasto i odbiorcę." }),
      recipient: season === "rok"
        ? { name: uni?.lead ?? `uczelnia w: ${city}`, role: "uczelnia", school: uni?.name }
        : { name: who.map((p) => p.name.split(" ")[0]).join(", "), role: "student", home: city },
      facts: [
        `Stanowisko: ${pos.name}; kierunki: ${pos.fields.join(", ")}; miejsce zwalnia się w ${year}`,
        ...(season === "rok" && uni ? [`Konkurs na uczelni: „${uni.contest}”, ${uni.when}; status współpracy: ${uni.status}`] : []),
        ...(season === "dom" ? [`Wiadomość grupowa do osób z: ${city}`] : []),
      ],
    });
    say(`Zaplanowano: ${city}. Dodano do spraw stanowiska.`);
  };

  return (
    <>
      <div className="drawer-bg" onClick={onClose} style={{ zIndex: 45 }} />
      <section className="modal" role="dialog" aria-label="Gdzie szukać">
        <div className="drawer-h">
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
            <span className="eyebrow">Gdzie szukać następcy · {pos.name} · {year}</span>
            <h2 className="title" style={{ fontSize: 22 }}>{match.length} {match.length === 1 ? "pasująca osoba" : "pasujące osoby"} w programie</h2>
            <span className="sm muted">Kierunki: {pos.fields.join(", ")} · dyplom do {year} ({cohort(year)})</span>
          </div>
          <button className="x" onClick={onClose} aria-label="Zamknij">×</button>
        </div>
        <div className="modal-b">
          <div className="map-col">
            <div className="seg" role="group" aria-label="Pora roku">
              <button className={season === "rok" ? "on" : undefined} onClick={() => setSeason("rok")}>Rok akademicki: gdzie studiują</button>
              <button className={season === "dom" ? "on" : undefined} onClick={() => setSeason("dom")}>Święta i wakacje: skąd pochodzą</button>
            </div>
            <svg viewBox="-4 -4 156 242" className="regmap" role="img" aria-label="Mapa regionu ze strefą 50 km wokół zakładu">
              <rect x="-4" y="-4" width="156" height="242" rx="6" className="map-bg" />
              <circle cx={X(PLANT.lon)} cy={Y(PLANT.lat)} r="50" className="zone" />
              <text x={X(PLANT.lon) - 46} y={Y(PLANT.lat) + 58} className="zone-t">50 km od zakładu</text>
              {Object.entries(CITIES).filter(([, c]) => c.lon >= 18.2 && c.lon <= 20.3 && c.lat >= 49.9 && c.lat <= 52.0).map(([name, c]) => {
                const n = counts.get(name)?.length ?? 0;
                return (
                  <g key={name}>
                    {n > 0 && <circle cx={X(c.lon)} cy={Y(c.lat)} r={3.5 + 3.2 * Math.sqrt(n)} className={`bubble ${season}`} />}
                    <circle cx={X(c.lon)} cy={Y(c.lat)} r="1.4" className="city" />
                    <text x={X(c.lon) + (LABEL[name]?.[0] ?? 4)} y={Y(c.lat) + (LABEL[name]?.[1] ?? -3)} className={`city-t${n ? " on" : ""}`}>{name}{n ? ` · ${n}` : ""}</text>
                  </g>
                );
              })}
              <rect x={X(PLANT.lon) - 3} y={Y(PLANT.lat) - 3} width="6" height="6" rx="1.5" className="plant" />
            </svg>
            <span className="xs muted">Odległości w linii prostej. Wielkość koła to liczba pasujących osób.</span>
          </div>

          <div className="stack" style={{ gap: 12, minWidth: 0 }}>
            <span className="eyebrow">Gdzie jechać · {season === "rok" ? "październik–czerwiec" : "grudzień, lipiec–sierpień"}</span>
            {ranking.map(([city, ps]) => (
              <div key={city} className="box">
                <div className="row"><b>{city}</b><span className="chip">{ps.length} os.</span><span className="spacer" />
                  {planned.has(`${season}-${city}`) ? <span className="chip ok">zaplanowano</span> : <button className="btn small" onClick={() => plan(city)}>Zaplanuj</button>}
                </div>
                <span className="sm muted">{tip(city, ps.length)}</span>
                <div className="row" style={{ gap: 4 }}>{ps.map((p) => <button key={p.id} className="chip plainchip" onClick={() => openProfile(p.id)}>{p.name}</button>)}</div>
              </div>
            ))}
            {ranking.length === 0 && (
              <div className="box gapbox"><span className="sm">Nikogo pasującego w programie. {young ? "Ten rocznik jest dziś w liceum: lekcja w centralnej sterowni dla klas mat-fiz w Wieluniu i Sieradzu." : "Potrzebny konkurs projektowy na uczelni z tym kierunkiem."}</span></div>
            )}
            <span className="eyebrow" style={{ marginTop: 6 }}>Najbliższe okazje</span>
            {EVENTS.filter((e) => e.season === season).map((e) => (
              <div key={e.id} className="ev"><span className="ev-d">{shortDate(e.when)}</span><span><b className="sm">{e.title}</b><br /><span className="xs muted">{e.city} · {e.for}</span></span></div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
