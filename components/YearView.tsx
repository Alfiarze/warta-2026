"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { STAGE4, YEARS, cohort, fits, rankFor, readyBy, type Person, type Slot } from "@/lib/mock";
import { useStore } from "@/lib/store";
import { Avatar, Level } from "./ui";

/** Zmiana stanu z animacją (View Transitions), jeśli przeglądarka ją obsługuje. */
function animate(fn: () => void) {
  const d = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (d.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) d.startViewTransition(() => flushSync(fn));
  else fn();
}

function PersonCard({ p, tag, onPick, action }: { p: Person; tag?: React.ReactNode; onPick: () => void; action?: React.ReactNode }) {
  return (
    <div className="pcard" style={{ viewTransitionName: `vt-${p.id}` }}>
      <button className="plain" onClick={onPick}><Avatar p={p} /></button>
      <span className="cand-n"><b className="sm">{p.name}</b><span className="xs muted">{p.school} · {p.field} · {p.home}, {p.km} km</span></span>
      {tag}
      <Level step={p.step} label={false} />
      {action}
    </div>
  );
}

function SlotCard({ s }: { s: Slot }) {
  return (
    <div className={`scard${s.person ? " ok" : ""}`} style={{ viewTransitionName: `vt-s-${s.id}` }}>
      <span className="scard-ico" aria-hidden="true">{s.person ? "✓" : "!"}</span>
      <span className="cand-n"><b className="sm">{s.pos.name}</b><span className="xs muted">{s.pos.dept}{s.pos.master ? ` · mistrz: ${s.pos.master.name}, ${s.pos.master.years} lat` : ""}</span></span>
    </div>
  );
}

/** Widok roku: kto odchodzi i kto może go zastąpić, z dopasowaniem do stanowisk. */
export default function YearView({ slots, onSlot }: { slots: Slot[]; onSlot: (pos: string, year: number) => void }) {
  const { people, openProfile, updatePerson, say } = useStore();
  const [year, setYear] = useState(2030);
  const [matched, setMatched] = useState(false);
  const [openStage, setOpenStage] = useState<number | null>(4);

  const out = slots.filter((s) => s.year === year).sort((a, b) => a.pos.name.localeCompare(b.pos.name));
  const outIds = new Set(out.map((s) => s.id));
  const cands = people.filter((p) => (p.slot ? outIds.has(p.slot) : p.grad <= year && out.some((s) => fits(p, s.pos))));
  const ready = cands.filter((p) => readyBy(p, year));
  const stageOf = (p: Person) => (readyBy(p, year) ? 4 : STAGE4.find((s) => s.step === p.step)?.n ?? 0);
  const pool = cands.filter((p) => stageOf(p) === 0);

  // Dopasowanie: następca przypisany albo najlepszy wolny kandydat jako propozycja.
  const used = new Set<string>();
  const pairs = out.map((s) => {
    if (s.person) { used.add(s.person.id); return { s, p: s.person, kind: "ok" as const }; }
    const best = rankFor(s, cands).find((p) => !used.has(p.id));
    if (best) { used.add(best.id); return { s, p: best, kind: "prop" as const }; }
    return { s, p: undefined, kind: "gap" as const };
  });
  const rest = cands.filter((p) => !used.has(p.id));

  const assign = (s: Slot, p: Person) => {
    updatePerson(p.id, { slot: s.id, history: [["dziś", `Przypisany jako następca: ${s.pos.name}, ${s.year}`], ...p.history] });
    say(`${p.name}: następca na ${s.pos.name.toLowerCase()}`);
  };

  return (
    <section className="card yv">
      <div className="yv-years" role="tablist" aria-label="Rok">
        {YEARS.map((y) => {
          const n = slots.filter((s) => s.year === y).length;
          return (
            <button key={y} role="tab" aria-selected={y === year} className={`yv-y${y === year ? " on" : ""}`} onClick={() => { setYear(y); setMatched(false); }}>
              <b>{y}</b><span className="xs">{n ? `odchodzi ${n}` : "–"}</span>
            </button>
          );
        })}
      </div>

      <div className="yv-sum">
        <div><span className="yv-big gapc">{out.length}</span><span className="sm">odchodzi w {year}</span></div>
        <div><span className="yv-big okc">{ready.length}</span><span className="sm">gotowych do pracy</span></div>
        <div><span className="yv-big infoc">{cands.length - ready.length}</span><span className="sm">w drodze ({cohort(year)})</span></div>
        <span className="spacer" />
        <button className={`btn${matched ? " ghost" : ""}`} onClick={() => animate(() => setMatched((m) => !m))} disabled={!out.length}>
          {matched ? "Pokaż listy" : "Dopasuj do stanowisk"}
        </button>
      </div>

      {!matched ? (
        <div className="yv-cols">
          <div className="stack" style={{ gap: 8, minWidth: 0 }}>
            <span className="eyebrow">Odchodzą w {year} · {out.length}</span>
            {out.map((s) => <button key={s.id} className="plain" onClick={() => onSlot(s.pos.id, s.year)}><SlotCard s={s} /></button>)}
            {!out.length && <span className="sm muted">W tym roku nikt nie odchodzi ze stanowisk inżynierskich.</span>}
          </div>
          <div className="stack" style={{ gap: 8, minWidth: 0 }}>
            <span className="eyebrow">Kto może ich zastąpić · {cands.length}</span>
            {[...STAGE4].reverse().map((st) => {
              const list = cands.filter((p) => stageOf(p) === st.n);
              const isOpen = openStage === st.n;
              return (
                <div key={st.n} className={`stg s${st.n}${isOpen ? " open" : ""}`}>
                  <button className="stg-h" onClick={() => setOpenStage(isOpen ? null : st.n)} aria-expanded={isOpen}>
                    <span className="stg-n">{st.n}</span>
                    <span className="cand-n"><b className="sm">{st.n === 4 ? "Gotowi do pracy" : st.name}</b><span className="xs muted">{st.n === 4 ? `stypendyści z dyplomem do ${year}` : st.long}</span></span>
                    <span className="stg-c">{list.length}</span>
                    <span aria-hidden="true">{isOpen ? "▾" : "▸"}</span>
                  </button>
                  {isOpen && list.map((p) => <PersonCard key={p.id} p={p} onPick={() => openProfile(p.id)} tag={p.slot ? <span className="chip ok">następca</span> : undefined} />)}
                  {isOpen && !list.length && <span className="sm muted" style={{ padding: "4px 12px 10px" }}>Nikogo na tym etapie.</span>}
                </div>
              );
            })}
            {(() => {
              const isOpen = openStage === 0;
              return (
                <div className={`stg s0${isOpen ? " open" : ""}`}>
                  <button className="stg-h" onClick={() => setOpenStage(isOpen ? null : 0)} aria-expanded={isOpen}>
                    <span className="stg-n">0</span>
                    <span className="cand-n"><b className="sm">Kontakt</b><span className="xs muted">zapis kodem QR, jeszcze przed konkursem</span></span>
                    <span className="stg-c">{pool.length}</span>
                    <span aria-hidden="true">{isOpen ? "▾" : "▸"}</span>
                  </button>
                  {isOpen && pool.map((p) => <PersonCard key={p.id} p={p} onPick={() => openProfile(p.id)} />)}
                </div>
              );
            })()}
          </div>
        </div>
      ) : (
        <div className="yv-pairs">
          {pairs.map(({ s, p, kind }) => (
            <div key={s.id} className={`pair ${kind}`}>
              <button className="plain" onClick={() => onSlot(s.pos.id, s.year)}><SlotCard s={s} /></button>
              <span className="pair-arrow" aria-hidden="true">→</span>
              {p ? (
                <PersonCard p={p} onPick={() => openProfile(p.id)}
                  tag={kind === "ok" ? <span className="chip ok">następca</span> : <span className="chip warn">propozycja</span>}
                  action={kind === "prop" ? <button className="btn small" onClick={() => assign(s, p)}>Przypisz</button> : undefined} />
              ) : (
                <div className="pcard gapcard"><span className="hole">+</span><span className="cand-n"><b className="sm">Luka</b><span className="xs">nikogo pasującego w programie</span></span></div>
              )}
            </div>
          ))}
          {rest.length > 0 && (
            <div className="stack" style={{ gap: 8, marginTop: 8 }}>
              <span className="eyebrow">Pozostali kandydaci · {rest.length}</span>
              {rest.map((p) => <PersonCard key={p.id} p={p} onPick={() => openProfile(p.id)} />)}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
