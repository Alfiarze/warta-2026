"use client";

import { useState } from "react";
import { OFFERS } from "@/lib/mock";
import { useStore } from "@/lib/store";

const ROAD: [string, string, string][] = [
  ["lato 2027", "Płatna praktyka", "5 200 zł/mies., zalicza 3 z 12 miesięcy wdrożenia"],
  ["paź 2027", "Stypendium", "1 500 zł/mies. przez ostatni rok studiów"],
  ["lut 2028", "Dyplom inżyniera", "Politechnika Łódzka, temat pracy na danych z młyna"],
  ["mar 2028", "Etat i wdrożenie", "9 miesięcy z Andrzejem zamiast 12"],
  ["gru 2028", "Samodzielnie", "Egzamin wewnętrzny, własna zmiana w utrzymaniu ruchu"],
];

export default function Student() {
  const [taken, setTaken] = useState<Set<string>>(new Set(["o2"]));
  const { messages, sendMsg } = useStore();
  const mine = messages.filter((m) => m.person === "kacper");
  const [reply, setReply] = useState("");
  const toggle = (id: string) => setTaken((t) => { const n = new Set(t); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  return (
    <>
      <div className="m-top"><span className="mark">ZW</span>Zmiana Warty<span className="spacer" /><span className="xs muted">Kacper</span></div>
      <h1 className="m-h">Cześć Kacper, masz 5 ofert</h1>

      <section className="m-card m-msgs">
        <div className="row"><span className="eyebrow">Wiadomości od Warty</span><span className="spacer" /><span className="xs muted">{mine.length}</span></div>
        <div className="thread">
          {mine.slice(-3).map((m) => <div key={m.id} className={`bubble ${m.from === "warta" ? "student" : "warta"}`}><span>{m.text}</span><small>{m.from === "warta" ? "Dominika, kadry" : "Ty"} · {m.when}</small></div>)}
        </div>
        <form className="row" style={{ gap: 6, flexWrap: "nowrap" }} onSubmit={(e) => { e.preventDefault(); if (!reply.trim()) return; sendMsg("kacper", reply.trim(), "student"); setReply(""); }}>
          <input className="inp" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Odpisz…" aria-label="Odpowiedź" />
          <button className="btn small" disabled={!reply.trim()}>Wyślij</button>
        </form>
      </section>

      <section className="m-hero">
        <span className="eyebrow">Miejsce, które czeka na Ciebie</span>
        <h2>Automatyk utrzymania ruchu, od 2028</h2>
        <span className="pay">od 9 000 zł brutto*</span>
        <span className="sm muted">Umowa o pracę, 6 km od domu. Praktyka skraca roczne wdrożenie o 3 miesiące.</span>
        <div className="m-mentor">
          <span className="avatar">A</span>
          <span>Uczy Cię Andrzej, który od 28 lat prowadzi sterowniki młynów. Obok niego Paweł, 29 lat, wrócił z Łodzi w 2022.</span>
        </div>
      </section>

      <section className="m-card">
        <span className="eyebrow">Twoja droga do etatu</span>
        <ol className="road">
          {ROAD.map(([when, what, detail], i) => (
            <li key={when} className={i === 0 ? "next" : undefined}>
              <span className="road-d">{when}</span>
              <span><b>{what}</b><br /><span className="xs muted">{detail}</span></span>
            </li>
          ))}
        </ol>
        <span className="xs muted">Daty orientacyjne. Gwarancja etatu pojawia się dopiero w umowie stypendialnej.</span>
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

      <p className="xs muted" style={{ margin: 0 }}>* Kwota orientacyjna, ostateczna w umowie o pracę. Pytania: Dominika, kadry Warty. <a href="#" className="link">Usuń moje dane</a></p>
    </>
  );
}
