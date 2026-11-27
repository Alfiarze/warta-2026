"use client";

import { useState } from "react";
import { OFFERS } from "@/lib/mock";

export default function Student() {
  const [taken, setTaken] = useState<Set<string>>(new Set(["o2"]));
  const toggle = (id: string) => setTaken((t) => { const n = new Set(t); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  return (
    <>
      <div className="m-top"><span className="mark">ZW</span>Zmiana Warty<span className="spacer" /><span className="xs muted">Kacper</span></div>
      <h1 className="m-h">Cześć Kacper, masz 5 ofert</h1>

      <section className="m-hero">
        <span className="eyebrow">Miejsce, które czeka na Ciebie</span>
        <h2>Automatyk utrzymania ruchu, od 2030</h2>
        <span className="pay">od 9 000 zł brutto*</span>
        <span className="sm muted">Umowa o pracę, 6 km od domu. Praktyka skraca roczne wdrożenie o 3 miesiące.</span>
        <div className="m-mentor">
          <span className="avatar">A</span>
          <span>Uczy Cię Andrzej, który od 28 lat prowadzi sterowniki młynów. Obok niego Paweł, 29 lat, wrócił z Łodzi w 2022.</span>
        </div>
      </section>

      {OFFERS.map((o) => (
        <article key={o.id} className={`offer${taken.has(o.id) ? " taken" : ""}`}>
          <div className="row"><span className="chip">{o.tag}</span><span className="spacer" /><span className="xs muted">{o.when}</span></div>
          <h3>{o.title}</h3>
          <span className="money">{o.money}</span>
          <ul>{o.points.map((p) => <li key={p}>{p}</li>)}</ul>
          <button className={`btn ${taken.has(o.id) ? "ghost" : ""}`} onClick={() => toggle(o.id)}>{taken.has(o.id) ? "Zapisany ✓" : "Biorę"}</button>
        </article>
      ))}

      <p className="xs muted" style={{ margin: 0 }}>* Kwota przykładowa w prototypie. Pytania: Dominika, kadry Warty. <a href="#" className="link">Usuń moje dane</a></p>
    </>
  );
}
