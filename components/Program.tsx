"use client";

import { useState } from "react";
import { BAD_HIRE, COSTS, COST_TOTAL, KPI, PILOT, POSITIONS, slots } from "@/lib/mock";
import { useStore } from "@/lib/store";
import Practices from "./Practices";
import { tys, zl } from "./ui";

const GAP = slots().filter((s) => !s.person && s.year >= 2029).length;

const QA: [string, string][] = [
  ["Ile kosztuje jeden inżynier, który zdał egzamin wewnętrzny?",
    "Ok. 87 tys. zł: 302 tys. zł rocznie podzielone przez ok. 3,5 etatu, które program daje co roku w stanie ustalonym (10 praktyk → 4 stypendia → 3–4 etaty). Konwersje to założenie: kalibrujemy je po pierwszym roku na własnych danych."],
  ["Co, jeśli w roku 1 nikt nie podpisze stypendium?",
    "Nie wydajemy 60 tys. zł na stypendia, a praktykanci zostają w planie jako następcy. W roku 2 dajemy ofertę także magistrantom i skracamy umowę do roku. KPI roku 1 to lejek (konkurs, praktyki, oceny), nie etaty."],
  ["Czym to się różni od ATS-a albo Excela?",
    "ATS zaczyna od ogłoszenia, a Warta zatrudnia za 5 lat: kończymy tam, gdzie ATS się zaczyna. Excel przechowuje kontakty, a my dajemy ofertę na każdym kroku i plan, który przetrwa odejście jednej osoby z kadr."],
  ["Nazwiska odchodzących, RODO i związki zawodowe?",
    "Plan nie zawiera nazwisk, daty są orientacyjne, a decyzja o odejściu należy do pracownika. Mistrz jest dobrowolny, za dodatek, według regulaminu uzgodnionego ze związkami. W bazie są tylko pełnoletni ze zgodą; dane znikają po 24 miesiącach bez aktywności."],
  ["Co z tego ma uczelnia?",
    "Tematy prac na danych z zakładu, kryterium PKA „współpraca z otoczeniem gospodarczym”, nagrody w konkursie i płatne zlecenie dla prowadzącego za przygotowanie zadania."],
];

export default function Program() {
  const { priority } = useStore();
  const prioCost = priority.size * (500 * 10 + 4800);
  const prioNames = POSITIONS.filter((p) => priority.has(p.id)).map((p) => p.name.toLowerCase()).join(", ");
  const [interns, setInterns] = useState(10);
  const [schol, setSchol] = useState(4);
  const s = Math.min(schol, interns);
  const fixed = 24000 + 14000 + 10000 + 15000 + prioCost;
  const cost = fixed + interns * 12000 + Math.round(interns / 2) * 4800 + interns * 600 + s * 15000 + Math.round(interns * 0.8) * 3600;
  const hires = s * 0.75 + (interns - s) * 0.08;
  const perHire = hires ? cost / hires : 0;
  const cover = Math.min((hires * 6) / GAP, 1);

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Program praktyk i koszty</span>
          <h1 className="title">Pilot od stycznia 2027, z obecnym zespołem kadr</h1>
          <p className="lead">Trzy kroki: konkurs projektowy na uczelni, płatna praktyka wakacyjna, stypendium z umową. Do tego Święta w domu. Szkoły dopiero w drugim roku.</p>
        </div>
      </div>

      <Practices />

      <section className="card">
        <div className="card-h"><h2 className="h2">Pierwszy rok</h2><span className="sm muted">0,5 etatu w kadrach w sezonie, 2–3 h tygodniowo poza nim</span></div>
        <div className="timeline">
          {PILOT.map(([when, what, how]) => (
            <div key={when} className="tl"><span className="xs muted">{when}</span><b>{what}</b><span className="sm muted">{how}</span></div>
          ))}
        </div>
      </section>

      <div className="grid2">
        <section className="card">
          <div className="card-h"><h2 className="h2">Kosztorys roczny</h2><span className="chip dark">{tys(COST_TOTAL + prioCost)}</span></div>
          <table className="costs">
            <tbody>
              {COSTS.map(([name, how, v]) => (
                <tr key={name}><td><b style={{ fontWeight: 600 }}>{name}</b><div className="xs muted">{how}</div></td><td>{zl(v)}</td></tr>
              ))}
              <tr><td><b style={{ fontWeight: 600 }}>★ Stanowiska priorytetowe ({priority.size})</b><div className="xs muted">{prioNames || "brak"}: +500 zł stypendium × 10 mies. i gwarantowany nocleg</div></td><td>{zl(prioCost)}</td></tr>
              <tr className="total"><td>Razem rocznie</td><td>{zl(COST_TOTAL + prioCost)}</td></tr>
            </tbody>
          </table>
        </section>

        <section className="card pad sim">
          <h2 className="h2">Symulacja efektów</h2>
          <div className="slider">
            <label htmlFor="i">Płatne praktyki wakacyjne <b>{interns}</b></label>
            <input id="i" type="range" min={4} max={20} value={interns} onChange={(e) => setInterns(+e.target.value)} />
          </div>
          <div className="slider">
            <label htmlFor="s">Stypendia rocznie <b>{s}</b></label>
            <input id="s" type="range" min={0} max={8} value={schol} onChange={(e) => setSchol(+e.target.value)} />
          </div>
          <div className="out">
            <div><span className="xs muted">Koszt rocznie</span><b>{tys(cost)}</b></div>
            <div><span className="xs muted">Inżynierowie rocznie</span><b>{hires.toLocaleString("pl-PL", { maximumFractionDigits: 1 })}</b></div>
            <div className="hl"><span className="xs muted">Koszt jednego inżyniera</span><b>{hires ? tys(perHire) : "–"}</b></div>
            <div><span className="xs muted">Luka 2029–2034 domknięta</span><b>{Math.round(cover * 100)}%</b></div>
          </div>
          <div className="compare">
            <div><span>Inżynier z programu</span><i style={{ width: `${Math.min(perHire / BAD_HIRE, 1) * 100}%`, background: "var(--lime)" }} /><span>{tys(perHire)}</span></div>
            <div><span>Nieudane wdrożenie z rynku</span><i style={{ width: "100%", background: "var(--gap)" }} /><span>{tys(BAD_HIRE)}</span></div>
          </div>
          <span className="xs muted">Założenia: 75% stypendystów zostaje na etacie, 8% praktykantów bez stypendium też. Kalibracja po roku 1.</span>
        </section>
      </div>

      <div className="grid2">
        <section className="card">
          <div className="card-h"><h2 className="h2">KPI</h2></div>
          <table className="kpi">
            <thead><tr><th>Wskaźnik</th><th>Rok 1</th><th>Rok 3</th><th>Rok 5</th></tr></thead>
            <tbody>{KPI.map(([k, a, b, c]) => <tr key={k}><td>{k}</td><td>{a}</td><td>{b}</td><td>{c}</td></tr>)}</tbody>
          </table>
        </section>
        <section className="card">
          <div className="card-h"><h2 className="h2">Pytania, które padną</h2></div>
          <div className="qa">
            {QA.map(([q, a], i) => (
              <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
