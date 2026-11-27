"use client";

import { useState } from "react";
import { POSITIONS, YEARS, cohort, fits, onStep, stepOf, type Person, type Slot } from "@/lib/mock";
import { useStore } from "@/lib/store";
import { Avatar, initials } from "./ui";

/** Sylwetka odchodzącego pracownika (bez nazwiska: plan nie pokazuje danych odchodzących). */
function Figure({ ok }: { ok: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`fig${ok ? " ok" : ""}`} aria-hidden="true">
      <circle cx="12" cy="7.5" r="4.2" />
      <path d="M3.5 22c.6-5 4-8 8.5-8s7.9 3 8.5 8z" />
    </svg>
  );
}

const graduatesOf = (people: Person[], y: number) => people.filter((p) => (y === YEARS[0] ? p.grad <= y : p.grad === y));

/**
 * Zmiana warty rok po roku: u góry osoby, które w danym roku odchodzą, na dole studenci z programu,
 * którzy wtedy kończą studia. Klik w rok pokazuje przekazania „odchodzi → następca” i absolwentów bez miejsca.
 */
export default function YearSwap({ slots, onSlot }: { slots: Slot[]; onSlot: (pos: string, year: number) => void }) {
  const { people, openProfile } = useStore();
  const [year, setYear] = useState(2030);
  // Wysokość pasów liczona z największego roku (3 postaci w rzędzie), żeby kolumny się wyrównały.
  const rowsOut = Math.ceil(Math.max(...YEARS.map((y) => slots.filter((s) => s.year === y).length), 1) / 3);
  const rowsIn = Math.ceil(Math.max(...YEARS.map((y) => graduatesOf(people, y).length), 1) / 3);
  const out = slots.filter((s) => s.year === year).sort((a, b) => Number(!!b.person) - Number(!!a.person));
  const grads = graduatesOf(people, year).sort((a, b) => a.km - b.km);
  const free = grads.filter((p) => !p.slot);
  const totalOut = slots.length;
  const totalIn = YEARS.reduce((a, y) => a + graduatesOf(people, y).length, 0);

  return (
    <section className="card swap">
      <div className="card-h">
        <div className="stack" style={{ gap: 2 }}>
          <h2 className="h2">Zmiana warty rok po roku</h2>
          <span className="sm muted">Do 2034 odchodzi {totalOut} inżynierów, a z programu kończy studia {totalIn} osób. Kliknij rok, żeby zobaczyć, kto kogo zastąpi.</span>
        </div>
        <div className="legend">
          <span><svg viewBox="0 0 24 24" className="fig sm" aria-hidden="true"><circle cx="12" cy="7.5" r="4.2" /><path d="M3.5 22c.6-5 4-8 8.5-8s7.9 3 8.5 8z" /></svg>odchodzi, brak następcy</span>
          <span><svg viewBox="0 0 24 24" className="fig sm ok" aria-hidden="true"><circle cx="12" cy="7.5" r="4.2" /><path d="M3.5 22c.6-5 4-8 8.5-8s7.9 3 8.5 8z" /></svg>odchodzi, następca jest</span>
          <span><i className="legend-av" />kończy studia (kolor: krok w programie)</span>
        </div>
      </div>

      <div className="swap-chart" role="list">
        {YEARS.map((y) => {
          const o = slots.filter((s) => s.year === y);
          const g = graduatesOf(people, y);
          return (
            <button key={y} role="listitem" className={`swap-col${y === year ? " on" : ""}`} onClick={() => setYear(y)}
              aria-label={`${y}: odchodzi ${o.length}, kończy studia ${g.length}`} aria-pressed={y === year}>
              <span className="swap-top" style={{ minHeight: rowsOut * 22 }}>
                {o.map((s) => <Figure key={s.id} ok={!!s.person} />)}
              </span>
              <span className="swap-mid">
                <span className="swap-n out">−{o.length}</span>
                <b>{y}</b>
                <span className="swap-n in">+{g.length}</span>
              </span>
              <span className="swap-bot" style={{ minHeight: rowsIn * 23 }}>
                {g.map((p) => (
                  <i key={p.id} className={`swap-av${p.slot ? " has" : ""}`} style={{ background: stepOf(p.step).color, color: onStep(p.step) }} title={`${p.name} · ${p.school}`}>{initials(p.name)}</i>
                ))}
              </span>
              <span className="xs muted">{cohort(y)}</span>
            </button>
          );
        })}
      </div>

      <div className="swap-detail">
        <div className="stack" style={{ gap: 8, minWidth: 0 }}>
          <span className="eyebrow">{year}: kto odchodzi i kto go zastąpi · {out.length}</span>
          {out.map((s) => (
            <button key={s.id} className="handover" onClick={() => onSlot(s.pos.id, s.year)}>
              <span className="ho-l">
                <Figure ok={!!s.person} />
                <span><b className="sm">{s.pos.name}</b><span className="xs muted">{s.pos.dept}{s.pos.master ? ` · mistrz: ${s.pos.master.name}, ${s.pos.master.years} lat` : ""}</span></span>
              </span>
              <span className="ho-arrow" aria-hidden="true">→</span>
              {s.person ? (
                <span className="ho-r"><Avatar p={s.person} /><span><b className="sm">{s.person.name}</b><span className="xs muted">{s.person.school} · {stepOf(s.person.step).short} · {s.person.home}</span></span></span>
              ) : (
                <span className="ho-r gap"><span className="hole">+</span><span><b className="sm">Luka</b><span className="xs">kliknij, żeby zobaczyć kandydatów</span></span></span>
              )}
            </button>
          ))}
          {!out.length && <span className="sm muted">W tym roku nikt nie odchodzi ze stanowisk inżynierskich.</span>}
        </div>

        <div className="stack" style={{ gap: 8, minWidth: 0 }}>
          <span className="eyebrow">Kończą studia w {year}{year === YEARS[0] ? " lub wcześniej" : ""} · {grads.length}</span>
          {grads.map((p) => {
            const pos = p.slot ? POSITIONS.find((x) => p.slot!.startsWith(x.id + "-")) : undefined;
            const fit = POSITIONS.filter((x) => fits(p, x));
            return (
              <button key={p.id} className="grad" onClick={() => openProfile(p.id)}>
                <Avatar p={p} />
                <span className="cand-n"><b className="sm">{p.name}</b><span className="xs muted">{p.school} · {p.field} · {p.home}, {p.km} km</span></span>
                {pos ? <span className="chip ok">następca: {pos.name.split(" ")[0].toLowerCase()}</span>
                  : fit.length ? <span className="chip info">pasuje do {fit.length} {fit.length === 1 ? "stanowiska" : "stanowisk"}</span>
                    : <span className="chip">poza stanowiskami</span>}
              </button>
            );
          })}
          {!grads.length && <span className="sm muted">Nikt z programu nie kończy studiów w tym roku. To rocznik, który {cohort(year).replace("dziś ", "dziś jest: ")}: trzeba go zdobyć teraz.</span>}
          {free.length > 0 && <span className="xs muted">{free.length} {free.length === 1 ? "osoba czeka" : "osoby czekają"} na przypisanie do miejsca.</span>}
        </div>
      </div>
    </section>
  );
}
