"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ENG_SHARE, EVENT_TYPES, RETIREMENTS, STAGES, STAGE_COLORS, STAGE_P, cohortToday, stay } from "@/lib/constants";

export type FStudent = { id: number; name: string; level: number; km: number | null; grad_year: number | null; uni_short: string | null; home: string };
export type FEvent = { id: number; title: string; date: string; place: string; type: string };

const pct = (n: number) => `${Math.round(n * 100)}%`;
const num = (n: number) => (Math.round(n * 10) / 10).toLocaleString("pl-PL", { maximumFractionDigits: 1 });
const H = 210;

/** Kogo i gdzie szukać, żeby zasilić rocznik kończący studia w danym roku. */
function eventTypesFor(d: number): string[] {
  if (d >= 5) return ["szkola", "region"];
  if (d >= 3) return ["uczelnia", "zaklad", "region"];
  return ["praktyka", "projekt", "zaklad"];
}

export default function Forecast({ students, events, academicYear, initialYear }: { students: FStudent[]; events: FEvent[]; academicYear: number; initialYear: number }) {
  const [share, setShare] = useState(ENG_SHARE);
  const [local, setLocal] = useState(true);
  const [sel, setSel] = useState(initialYear);
  const [hover, setHover] = useState<number | null>(null);

  const years = useMemo(() => {
    return RETIREMENTS.map(([year, out]) => {
      const need = Math.round((out * share) / 100);
      const people = students
        .filter((s) => s.grad_year === year)
        .map((s) => {
          const st = stay(s.km);
          const p = STAGE_P[s.level - 1] * (local ? st.f : 1);
          return { ...s, st, p };
        })
        .sort((a, b) => b.p - a.p);
      const expected = people.reduce((a, s) => a + s.p, 0);
      const covered = Math.min(expected, need);
      return { year, out, need, people, expected, covered, missing: Math.max(need - expected, 0) };
    });
  }, [students, share, local]);

  const total = years.reduce((a, y) => a + y.need, 0);
  const expected = years.reduce((a, y) => a + y.expected, 0);
  const inBase = years.reduce((a, y) => a + y.people.length, 0);
  const near = years.reduce((a, y) => a + y.people.filter((p) => (p.km ?? 999) <= 50).length, 0);
  const top = Math.max(...years.map((y) => y.need), 1);
  const cur = years.find((y) => y.year === sel) ?? years[0];
  const d = cur.year - academicYear;
  const avgStay = local ? 0.8 : 1;
  const contacts = Math.ceil(cur.missing / (STAGE_P[0] * avgStay));
  const interns = Math.ceil(cur.missing / (STAGE_P[2] * avgStay));
  const types = eventTypesFor(d);
  const nextEvent = types.map((t) => events.find((e) => e.type === t)).find(Boolean);

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="controls" role="group" aria-label="Założenia prognozy">
        <label className="ctl">
          <span>Odejścia, które wymagają inżyniera: <b>{share}%</b></span>
          <input type="range" min={10} max={50} step={5} value={share} onChange={(e) => setShare(Number(e.target.value))} />
        </label>
        <label className="ctl check">
          <input type="checkbox" checked={local} onChange={(e) => setLocal(e.target.checked)} />
          <span>Uwzględnij miejsce zamieszkania <small>(z okolicy zostają dłużej)</small></span>
        </label>
      </div>

      <div className="tiles">
        <div className="tile"><span className="lbl">Potrzeba {years[0].year}–{years[years.length - 1].year}</span><b className="hero">{total}</b><span>inżynierów na miejsce odchodzących</span></div>
        <div className="tile"><span className="lbl">W programie z dyplomem w tych latach</span><b className="hero">{inBase}</b><span>{near} z nich mieszka do 50 km od zakładu</span></div>
        <div className="tile"><span className="lbl">Spodziewane zatrudnienia</span><b className="hero">{num(expected)}</b><span>ważone etapem{local ? " i miejscem zamieszkania" : ""}</span></div>
        <div className="tile warn"><span className="lbl">Luka</span><b className="hero">{num(Math.max(total - expected, 0))}</b><span>program pokrywa dziś {pct(Math.min(expected / total, 1))} potrzeb</span></div>
      </div>

      <section className="card pad" aria-label="Oś czasu: zapotrzebowanie i program">
        <div className="head" style={{ alignItems: "center" }}>
          <h2 className="h2">Oś czasu: ilu inżynierów potrzeba w danym roku i ilu da program</h2>
          <div className="legend">
            <span><i style={{ background: "#3f7a12" }} />pokryte przez program</span>
            <span><i style={{ background: "#4f86d6" }} />brakuje</span>
          </div>
        </div>
        <div className="chart" role="list">
          {years.map((y) => {
            const on = y.year === cur.year;
            const hCov = Math.round((y.covered / top) * H);
            const hMiss = Math.max(Math.round((y.missing / top) * H) - (hCov > 0 ? 2 : 0), 0);
            return (
              <button key={y.year} type="button" role="listitem" className={`col${on ? " on" : ""}`} onClick={() => setSel(y.year)}
                onMouseEnter={() => setHover(y.year)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(y.year)} onBlur={() => setHover(null)}
                aria-pressed={on} aria-label={`${y.year}: potrzeba ${y.need}, w programie ${y.people.length}, spodziewane ${num(y.expected)}`}>
                <span className="col-plot" style={{ height: H + 22 }}>
                  <span className="col-v">{y.need}</span>
                  <span className="seg miss" style={{ height: hMiss }} />
                  {hCov > 0 && <span className="seg cov" style={{ height: hCov }} />}
                  {hover === y.year && (
                    <span className="tip" role="tooltip">
                      <b>{y.year}</b>
                      <span>Odejścia: {y.out}</span>
                      <span>Potrzeba inżynierów: {y.need}</span>
                      <span>W programie: {y.people.length}</span>
                      <span>Spodziewane: {num(y.expected)}</span>
                      <span>Brakuje: {num(y.missing)}</span>
                    </span>
                  )}
                </span>
                <span className="col-dots" aria-hidden="true">
                  {y.people.slice(0, 12).map((p) => (
                    <i key={p.id} style={{ background: STAGE_COLORS[p.level - 1], opacity: local ? 0.45 + p.st.f * 0.55 : 1 }} />
                  ))}
                  {y.people.length > 12 && <small>+{y.people.length - 12}</small>}
                </span>
                <b className="col-y">{y.year}</b>
                <span className="col-c">{cohortToday(y.year, academicYear)}</span>
              </button>
            );
          })}
        </div>
        <div className="legend" style={{ marginTop: 12 }}>
          <span className="xs muted">Kropki: osoby w programie z dyplomem w danym roku, kolor to etap</span>
          {STAGES.map((s, i) => <span key={s.n}><i className="round" style={{ background: STAGE_COLORS[i] }} />{s.name}</span>)}
        </div>
      </section>

      <section className="yearbox" aria-label={`Rok ${cur.year}`}>
        <div className="yearbox-l">
          <span className="lbl">Rok {cur.year} · {cohortToday(cur.year, academicYear)}</span>
          <h2 className="h1" style={{ fontSize: 28 }}>
            Potrzeba {cur.need}, program da ok. {num(cur.expected)}
          </h2>
          {cur.missing > 0 ? (
            <p>
              Brakuje <b>{num(cur.missing)}</b>. Żeby to domknąć, potrzeba ok. <b>{contacts} nowych kontaktów</b> z tego rocznika
              albo ok. <b>{interns} praktykantów</b>. Praktyka daje {Math.round(STAGE_P[2] / STAGE_P[0])} razy większą szansę na etat niż sam kontakt.
            </p>
          ) : (
            <p>Program pokrywa potrzeby tego roku. Pilnuj, żeby te osoby nie ostygły.</p>
          )}
          {nextEvent && (
            <Link className="btn btn-lime" href={`/wydarzenia/${nextEvent.id}`} style={{ alignSelf: "flex-start" }}>
              Najbliższa okazja: {nextEvent.title} ({EVENT_TYPES[nextEvent.type].label.toLowerCase()}, {nextEvent.place})
            </Link>
          )}
        </div>
        <div className="yearbox-r">
          <span className="lbl" style={{ color: "#9fb3c8" }}>Kto już jest w programie · najwyższa szansa na górze</span>
          {cur.people.length === 0 && <p className="muted-d">Nikogo z tego rocznika. Pierwsze kontakty da spotkanie w szkole lub na uczelni.</p>}
          {cur.people.map((p) => (
            <Link key={p.id} href={`/studenci/${p.id}`} className="who">
              <i style={{ background: STAGE_COLORS[p.level - 1] }} aria-hidden="true" />
              <span className="who-n">{p.name}<small>{STAGES[p.level - 1].name} · {p.home || "–"}{p.km != null ? `, ${p.km} km` : ""}</small></span>
              <span className={`chip ${p.st.tone}`}>{p.st.label}</span>
              <b className="who-p">{pct(p.p)}</b>
            </Link>
          ))}
        </div>
      </section>

      <details className="add">
        <summary className="link">Pokaż jako tabelę i założenia</summary>
        <div className="card tbl-wrap" style={{ marginTop: 12 }}>
          <table>
            <thead><tr><th>Rok</th><th>Kto to dziś</th><th>Odejścia</th><th>Potrzeba inżynierów</th><th>W programie</th><th>Spodziewane</th><th>Brakuje</th></tr></thead>
            <tbody>
              {years.map((y) => (
                <tr key={y.year}><td><b>{y.year}</b></td><td>{cohortToday(y.year, academicYear)}</td><td>{y.out}</td><td>{y.need}</td><td>{y.people.length}</td><td>{num(y.expected)}</td><td>{num(y.missing)}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="small muted" style={{ padding: "12px 16px", margin: 0, lineHeight: 1.55 }}>
            Szansa na etat według etapu: {STAGES.map((s, i) => `${s.name} ${pct(STAGE_P[i])}`).join(", ")}.
            Miejsce zamieszkania: do 20 km ×1, do 50 km ×0,8, dalej ×0,5. Odejścia poglądowe, do podmiany na dane kadr.
            Założenia do sprawdzenia na danych zakładu: np. średni staż pracowników dojeżdżających ponad 50 km.
          </p>
        </div>
      </details>
    </div>
  );
}
