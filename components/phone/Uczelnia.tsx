"use client";

import { useState } from "react";
import { CONTEST, POSITIONS, fits } from "@/lib/mock";
import { useStore } from "@/lib/store";

/** Panel opiekuna na uczelni: wolne miejsca praktyk Warty i propozycje studentów. */
function Miejsca() {
  const { practices, people, propose, say } = useStore();
  const [pick, setPick] = useState<Record<string, string>>({});
  const mine = people.filter((p) => p.school === "PŁ");
  return (
    <>
      <p className="m-p">Warta publikuje miejsca płatnych praktyk. Zaproponuj swoich studentów: znasz ich najlepiej. Kadry zakładu potwierdzają w ciągu tygodnia.</p>
      {practices.map((pr) => {
        const conf = pr.proposals.filter((q) => q.status === "confirmed").length;
        const free = pr.places - conf;
        const ours = pr.proposals.filter((q) => q.uni === "PŁ");
        const pos = POSITIONS.find((p) => p.id === pr.pos);
        const cand = mine.filter((p) => !pr.proposals.some((q) => q.person === p.id) && (!pos || fits(p, pos)));
        return (
          <article key={pr.id} className="offer">
            <div className="row"><span className={`chip ${free ? "ok" : ""}`}>{free ? `wolne: ${free} z ${pr.places}` : "komplet"}</span><span className="spacer" /><span className="xs muted">{pr.when}</span></div>
            <h3>{pr.title}</h3>
            <span className="sm muted">{pr.pay.toLocaleString("pl-PL")} zł/mies.{pr.lodging ? " · nocleg" : ""} · mistrz: {pr.mentor} · kierunki: {pos?.fields.join(", ")}</span>
            {ours.map((q) => {
              const p = people.find((x) => x.id === q.person);
              return <span key={q.person} className="sm">✓ {p?.name}: <b>{q.status === "confirmed" ? "przyjęty" : q.status === "rejected" ? "odrzucony" : "czeka na kadry"}</b></span>;
            })}
            {free > 0 && cand.length > 0 && (
              <div className="row" style={{ flexWrap: "nowrap" }}>
                <select className="inp" value={pick[pr.id] ?? ""} onChange={(e) => setPick({ ...pick, [pr.id]: e.target.value })} aria-label="Student">
                  <option value="">Wybierz studenta</option>
                  {cand.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.field}</option>)}
                </select>
                <button className="btn small" disabled={!pick[pr.id]} onClick={() => { propose(pr.id, { person: pick[pr.id], uni: "PŁ", by: CONTEST.lead }); say("Propozycja wysłana do kadr Warty"); setPick({ ...pick, [pr.id]: "" }); }}>Zaproponuj</button>
              </div>
            )}
          </article>
        );
      })}
    </>
  );
}

export default function Uczelnia() {
  const [tab, setTab] = useState<"miejsca" | "konkurs">("miejsca");
  return (
    <>
      <div className="m-top"><span className="mark">ZW</span>{CONTEST.uni} · panel opiekuna</div>
      <div className="seg" role="group" aria-label="Widok">
        <button className={tab === "miejsca" ? "on" : undefined} onClick={() => setTab("miejsca")}>Miejsca praktyk</button>
        <button className={tab === "konkurs" ? "on" : undefined} onClick={() => setTab("konkurs")}>Konkurs</button>
      </div>
      {tab === "miejsca" ? <Miejsca /> : <Konkurs />}
    </>
  );
}

function Konkurs() {
  const [picked, setPicked] = useState<Set<string>>(new Set(["Kacper Nowak"]));
  const [sent, setSent] = useState(false);
  const toggle = (n: string) => setPicked((p) => { const s = new Set(p); if (s.has(n)) s.delete(n); else if (s.size < 3) s.add(n); return s; });

  if (sent) {
    return (
      <div className="m-card done-box">
        <span className="tick">✓</span>
        <h1 className="m-h" style={{ fontSize: 21 }}>Wskazanie wysłane</h1>
        <p className="m-p">{[...picked].join(", ")} dostaną od Warty ofertę płatnej praktyki. Nagrody w konkursie: 3 000, 2 000 i 1 000 zł.</p>
      </div>
    );
  }

  return (
    <>
      <span className="eyebrow">Konkurs projektowy · zimowy 2026/27</span>
      <h1 className="m-h" style={{ fontSize: 21 }}>{CONTEST.title}</h1>
      <p className="m-p">Prowadząca: {CONTEST.lead}. Wskaż do 3 najlepszych. Pierwszy odsiew robi uczelnia, kadry Warty dostają krótką listę.</p>
      <div className="m-card" style={{ gap: 0 }}>
        {CONTEST.teams.map(([n, w]) => (
          <label key={n} className="pickrow">
            <input type="checkbox" checked={picked.has(n)} onChange={() => toggle(n)} />
            <span><b className="sm">{n}</b><br /><span className="xs muted">{w}</span></span>
          </label>
        ))}
      </div>
      <button className="btn block" onClick={() => setSent(true)}>Wyślij wskazanie ({picked.size}/3)</button>
      <p className="xs muted" style={{ margin: 0 }}>Uczelnia ma z tego tematy prac na danych z zakładu, kryterium PKA i płatne zlecenie za przygotowanie zadania.</p>
    </>
  );
}
