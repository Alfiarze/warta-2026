"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { STAGE4, YEARS, cohort, fits, readyBy, type Person, type Slot } from "@/lib/mock";
import { aiKey, evaluate, rankBy } from "@/lib/criteria";
import { useStore } from "@/lib/store";
import PersonTile from "./PersonTile";
import StepTabs from "./StepTabs";

/** Zmiana stanu z animacją (View Transitions), jeśli przeglądarka ją obsługuje. */
function animate(fn: () => void) {
  const d = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (d.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) d.startViewTransition(() => flushSync(fn));
  else fn();
}


/** Licznik, który nabija się od zera do wyniku (z opóźnieniem dla kolejnych wierszy). */
const STEP_MS = 700;

function CountUp({ to, delay, ms = 1400 }: { to: number; delay: number; ms?: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now() + delay;
    const tick = (t: number) => {
      const k = Math.min(Math.max((t - t0) / ms, 0), 1);
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, delay, ms]);
  return <>{v} pkt</>;
}

/** Sylwetka: zapotrzebowanie na osobę na stanowisku (bez danych odchodzącego). */
function Silhouette({ ok }: { ok: boolean }) {
  return (
    <span className={`sil${ok ? " ok" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="4" /><path d="M4.5 21c.7-4.3 3.7-6.8 7.5-6.8s6.8 2.5 7.5 6.8z" /></svg>
    </span>
  );
}

function SlotTile({ s }: { s: Slot }) {
  return (
    <div className={`ptile slot${s.person ? " filled" : ""}`} style={{ viewTransitionName: `vt-s-${s.id}` }}>
      <Silhouette ok={!!s.person} />
      <span className="cand-n">
        <b className="sm">{s.pos.name}</b>
        <span className="xs muted">{s.pos.dept}{s.kind === "nowe" ? " · nowe miejsce z planu zmian" : s.pos.master ? ` · uczy ${s.pos.master.name}, ${s.pos.master.years} lat stażu` : " · mistrz do wskazania"}</span>
      </span>
      <span className={`chip ${s.person ? "ok" : s.kind === "nowe" ? "ok" : "gap"}`}>{s.person ? "ma następcę" : s.kind === "nowe" ? "nowe miejsce" : "wolne"}</span>
    </div>
  );
}

/** Widok roku: kto odchodzi i kto może go zastąpić, z animowanym dopasowaniem do stanowisk. */
export default function YearView({ slots, onSlot }: { slots: Slot[]; onSlot: (pos: string, year: number) => void }) {
  const { people, updatePerson, say, criteria, thresh, aiScores } = useStore();
  const [year, setYear] = useState(2030);
  const [matched, setMatched] = useState(false);
  const [stage, setStage] = useState<string | null>(null);

  const out = slots.filter((s) => s.year === year).sort((a, b) => Number(!!b.person) - Number(!!a.person) || a.pos.name.localeCompare(b.pos.name));
  const outIds = new Set(out.map((s) => s.id));
  const cands = people.filter((p) => (p.slot ? outIds.has(p.slot) : p.grad <= year && out.some((s) => fits(p, s.pos))));
  const stageOf = (p: Person) => (readyBy(p, year) ? 4 : STAGE4.find((s) => s.step === p.step)?.n ?? 0);
  const steps = [
    { key: "0", n: 0, label: "Kontakt" }, ...STAGE4.slice(0, 3).map((s) => ({ key: String(s.n), n: s.n, label: s.name })), { key: "4", n: 4, label: "Gotowi" },
  ].map((s) => ({ ...s, count: cands.filter((p) => stageOf(p) === s.n).length }));
  const cur = stage ?? [...steps].reverse().find((s) => s.count)?.key ?? "0";
  const list = cands.filter((p) => String(stageOf(p)) === cur);
  const ready = cands.filter((p) => readyBy(p, year)).length;

  const used = new Set<string>();
  const pairs = out.map((s) => {
    if (s.person) { used.add(s.person.id); return { s, p: s.person, kind: "ok" as const }; }
    const best = rankBy(s, cands, criteria, s.kind === "nowe" ? "nowe" : "zast", thresh, aiScores).map((r) => r.p).find((p) => !used.has(p.id));
    if (best) { used.add(best.id); return { s, p: best, kind: "prop" as const }; }
    return { s, p: undefined, kind: "gap" as const };
  });
  const filledN = pairs.filter((x) => x.p).length;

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
            <button key={y} role="tab" aria-selected={y === year} className={`yv-y${y === year ? " on" : ""}`} onClick={() => { setYear(y); setMatched(false); setStage(null); }}>
              <b>{y}</b><span className="xs">{n ? `odchodzi ${n}` : "–"}</span>
            </button>
          );
        })}
      </div>

      <div className="yv-sum">
        <span className="yv-kpi"><b className="gapc">{out.length}</b> odchodzi w {year}</span>
        <span className="yv-kpi"><b className="okc">{ready}</b> gotowych do pracy</span>
        <span className="yv-kpi"><b className="infoc">{cands.length - ready}</b> w drodze · {cohort(year)}</span>
        <span className="spacer" />
        <button className={`btn${matched ? " ghost" : ""}`} onClick={() => setMatched((m) => !m)} disabled={!out.length}>
          {matched ? "← Pokaż listy" : "Dopasuj do stanowisk"}
        </button>
      </div>

      <div className={`yv-grid${matched ? " matched" : ""}`}>
        <div className="yv-head">
          <span className="eyebrow">{out.some((s) => s.kind === "nowe") ? `Do obsadzenia w ${year}` : `Odchodzą w ${year}`}</span>
          <b className="yv-head-c">{out.length} {out.length === 1 ? "miejsce" : "miejsca"}</b>
          <span className="xs muted">{out.filter((s) => s.person).length} z następcą</span>
        </div>
        <span />
        {matched ? (
          <div className="yv-head match">
            <span className="eyebrow">Dopasowanie</span>
            <b className="yv-head-c">{filledN} z {out.length} miejsc z kandydatem</b>
            <span className="xs muted">zielone: przypisany następca · żółte: najlepsza propozycja</span>
          </div>
        ) : (
          <StepTabs items={steps} value={cur} onChange={(k) => setStage(k)} />
        )}

        <div className="yv-list">
          {out.map((s) => <button key={s.id} className="plain" onClick={() => onSlot(s.pos.id, s.year)}><SlotTile s={s} /></button>)}
          {!out.length && <span className="sm muted">W tym roku nikt nie odchodzi ze stanowisk inżynierskich.</span>}
        </div>
        <div className="yv-list arrows" aria-hidden="true">{matched && out.map((s, i) => <span key={s.id} className="yv-arrow" style={{ animationDelay: `${i * STEP_MS + 250}ms` }}>→</span>)}</div>
        <div className="yv-list">
          {matched
            ? pairs.map(({ s, p, kind }, i) => (
              <div key={s.id} className="mslot">
                <span className="mslot-ph" style={{ animationDelay: `${i * STEP_MS + 450}ms` }}>szukam kandydata…</span>
                <div className="mslot-in" style={{ animationDelay: `${i * STEP_MS + 450}ms` }}>
                  {p ? (
                    <PersonTile p={p} className={`${kind} pop`} meta={`${p.school} · ${p.home}, ${p.km} km${p.hire ? " · „zatrudniłbym”" : ""}`}
                      right={<>
                        <span className={`score ${kind}`}><CountUp to={evaluate(p, s, criteria, s.kind === "nowe" ? "nowe" : "zast", thresh, aiScores[aiKey(s.pos.id, p.id)]).total} delay={i * STEP_MS + 650} /></span>
                        {kind === "prop" && <button className="btn small" onClick={() => assign(s, p)}>Przypisz</button>}
                      </>} />
                  ) : (
                    <div className="ptile gaptile"><span className="hole">+</span><span className="cand-n"><b className="sm">Luka</b><span className="xs">nikogo pasującego w programie</span></span></div>
                  )}
                </div>
              </div>
            ))
            : list.map((p) => <PersonTile key={p.id} p={p} vt right={p.slot ? <span className="chip ok">następca</span> : undefined} />)}
          {!matched && !list.length && <span className="sm muted">Nikogo na tym etapie.</span>}
        </div>
      </div>
    </section>
  );
}
