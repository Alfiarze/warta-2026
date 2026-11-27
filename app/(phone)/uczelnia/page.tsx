"use client";

import { useState } from "react";
import { CONTEST } from "@/lib/mock";

export default function Uczelnia() {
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
      <div className="m-top"><span className="mark">ZW</span>{CONTEST.uni}</div>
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
