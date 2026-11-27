"use client";

import { useState } from "react";

export default function Ocena() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const [hire, setHire] = useState<boolean | null>(null);
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="m-card done-box">
        <span className="tick">✓</span>
        <h1 className="m-h" style={{ fontSize: 21 }}>Dziękujemy, Tomaszu</h1>
        <p className="m-p">{hire ? "Weronika dostanie propozycję stypendium i rozmowę w styczniu." : "Kadry porozmawiają z Weroniką o dalszych krokach."} Dodatek mistrza zostanie naliczony za ten miesiąc.</p>
      </div>
    );
  }

  return (
    <>
      <div className="m-top"><span className="mark">ZW</span>Ocena praktyki · 10 sekund</div>
      <h1 className="m-h">Weronika Kaczmarek</h1>
      <p className="m-p">Automatyka i robotyka, PŁ · praktyka 1.07–31.08 · przemiał</p>
      <div className="m-card">
        <b>Samodzielność</b>
        <div className="scale">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" className={a === n ? "on" : undefined} onClick={() => setA(n)}>{n}</button>)}</div>
      </div>
      <div className="m-card">
        <b>Wiedza techniczna</b>
        <div className="scale">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" className={b === n ? "on" : undefined} onClick={() => setB(n)}>{n}</button>)}</div>
      </div>
      <div className="m-card">
        <b>Zatrudniłbyś ją w swoim dziale?</b>
        <div className="yn">
          <button type="button" className={hire === true ? "on yes" : undefined} onClick={() => setHire(true)}>Tak</button>
          <button type="button" className={hire === false ? "on" : undefined} onClick={() => setHire(false)}>Nie</button>
        </div>
      </div>
      <label className="field">Komentarz (opcjonalnie)<textarea rows={2} placeholder="np. samodzielna, chce wrócić" /></label>
      <button className="btn block" disabled={!a || !b || hire === null} onClick={() => setSent(true)} style={!a || !b || hire === null ? { opacity: .4 } : undefined}>Wyślij ocenę</button>
    </>
  );
}
