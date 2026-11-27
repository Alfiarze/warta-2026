"use client";

import { useEffect, useRef, useState } from "react";
import { OFFERS } from "@/lib/mock";
import { useStore } from "@/lib/store";

const ROAD: [string, string, string][] = [
  ["lato 2027", "Płatna praktyka", "5 200 zł/mies., zalicza 3 z 12 miesięcy wdrożenia"],
  ["paź 2027", "Stypendium", "1 500 zł/mies. przez ostatni rok studiów"],
  ["lut 2028", "Dyplom inżyniera", "Politechnika Łódzka, temat pracy na danych z młyna"],
  ["mar 2028", "Etat i wdrożenie", "9 miesięcy z Andrzejem zamiast 12"],
  ["gru 2028", "Samodzielnie", "Egzamin wewnętrzny, własna zmiana w utrzymaniu ruchu"],
];

const S = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
const IcHome = () => <svg {...S}><path d="M4 11 12 4l8 7" /><path d="M6 10v10h12V10" /></svg>;
const IcRoad = () => <svg {...S}><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M8 18h6a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h6" /></svg>;
const IcGift = () => <svg {...S}><rect x="3.5" y="9" width="17" height="11" rx="1.5" /><path d="M3.5 13h17M12 9v11M12 9c-1.5-3.5-5-4-5-1.5S10 9 12 9zm0 0c1.5-3.5 5-4 5-1.5S14 9 12 9z" /></svg>;
const IcMe = () => <svg {...S}><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6" /></svg>;
const IcChat = () => <svg {...S}><path d="M5 18.5V6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7a2.5 2.5 0 0 1-2.5 2.5H9z" /><path d="M9 9h6M9 12h4" /></svg>;
const IcClose = () => <svg {...S}><path d="M6 6l12 12M18 6 6 18" /></svg>;

type Tab = "start" | "droga" | "oferty" | "profil";
const TABS: [Tab, string, React.FC][] = [["start", "Start", IcHome], ["droga", "Droga", IcRoad], ["oferty", "Oferty", IcGift], ["profil", "Profil", IcMe]];

/** Aplikacja studenta: start, droga do etatu, oferty, profil. Czat z kadrami w dymku. */
export default function Student() {
  const [taken, setTaken] = useState<Set<string>>(new Set(["o2"]));
  const [tab, setTab] = useState<Tab>("start");
  const [chat, setChat] = useState(false);
  const { messages, sendMsg } = useStore();
  const mine = messages.filter((m) => m.person === "kacper");
  const fromWarta = mine.filter((m) => m.from === "warta").length;
  // Wiadomości sprzed wejścia na ekran liczymy jako przeczytane, poza ostatnią od Warty.
  const [seen, setSeen] = useState(Math.max(0, fromWarta - 1));
  const unread = chat ? 0 : Math.max(0, fromWarta - seen);
  const [reply, setReply] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const toggle = (id: string) => setTaken((t) => { const n = new Set(t); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const open = OFFERS.length - taken.size;

  useEffect(() => { if (chat) { setSeen(fromWarta); end.current?.scrollIntoView({ block: "end" }); } }, [chat, fromWarta]);
  const go = (t: Tab) => { setTab(t); setChat(false); document.querySelector(".screen-b")?.scrollTo({ top: 0 }); };

  return (
    <>
      <div className="m-top"><span className="mark">ZW</span>Zmiana Warty<span className="spacer" /><span className="xs muted">Kacper</span></div>

      {tab === "start" && (
        <>
          <h1 className="m-h">Cześć Kacper!</h1>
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
          <button className="m-card m-next" onClick={() => go("droga")}>
            <span className="eyebrow">Następny krok</span>
            <b>Płatna praktyka · lato 2027</b>
            <span className="xs muted">5 200 zł/mies. · potwierdź termin do 15 grudnia →</span>
          </button>
          <button className="m-card m-next" onClick={() => go("oferty")}>
            <span className="eyebrow">Oferty dla Ciebie</span>
            <b>{open > 0 ? `${open} czeka na Twoją decyzję` : "Wszystkie oferty wybrane"}</b>
            <span className="xs muted">praktyka, stypendium, kurs SEP, autokar na święta →</span>
          </button>
        </>
      )}

      {tab === "droga" && (
        <>
          <h1 className="m-h">Twoja droga do etatu</h1>
          <section className="m-card">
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
        </>
      )}

      {tab === "oferty" && (
        <>
          <h1 className="m-h">Oferty dla Ciebie</h1>
          {OFFERS.map((o) => (
            <article key={o.id} className={`offer${taken.has(o.id) ? " taken" : ""}`}>
              <div className="row"><span className="chip">{o.tag}</span><span className="spacer" /><span className="xs muted">{o.when}</span></div>
              <h3>{o.title}</h3>
              <span className="money">{o.money}</span>
              <ul>{o.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <button className={`btn ${taken.has(o.id) ? "ghost" : ""}`} onClick={() => toggle(o.id)}>{taken.has(o.id) ? "Zapisany ✓" : "Biorę"}</button>
            </article>
          ))}
        </>
      )}

      {tab === "profil" && (
        <>
          <h1 className="m-h">Mój profil</h1>
          <section className="m-card">
            <dl className="facts">
              <dt>Uczelnia</dt><dd>Politechnika Łódzka</dd>
              <dt>Kierunek</dt><dd>Automatyka i robotyka, III rok</dd>
              <dt>Dyplom</dt><dd>2028</dd>
              <dt>Dom</dt><dd>Działoszyn, 6 km od zakładu</dd>
              <dt>Opiekun</dt><dd>Dominika, kadry Warty</dd>
            </dl>
          </section>
          <section className="m-card">
            <span className="eyebrow">Zgody</span>
            <span className="sm">Kontakt w sprawie praktyk i ofert: tak</span>
            <span className="xs muted">Dane znikają po 24 miesiącach bez kontaktu.</span>
            <a href="#" className="link" onClick={(e) => e.preventDefault()}>Usuń moje dane</a>
          </section>
        </>
      )}

      {tab !== "droga" && tab !== "profil" && <p className="xs muted" style={{ margin: 0 }}>* Kwota orientacyjna, ostateczna w umowie o pracę.</p>}
      <div className="m-pad" aria-hidden="true" />

      {chat && (
        <div className="m-chat" role="dialog" aria-label="Czat z kadrami Warty">
          <div className="m-chat-h">
            <span className="avatar" style={{ background: "var(--navy)", color: "#fff" }}>D</span>
            <span className="stack" style={{ gap: 0, flex: 1 }}><b className="sm">Dominika, kadry Warty</b><span className="xs muted">odpowiada zwykle w ciągu dnia</span></span>
            <button className="m-x" onClick={() => setChat(false)} aria-label="Zamknij czat"><IcClose /></button>
          </div>
          <div className="thread m-thread">
            {mine.map((m) => <div key={m.id} className={`bubble ${m.from === "warta" ? "student" : "warta"}`}><span>{m.text}</span><small>{m.from === "warta" ? "Dominika" : "Ty"} · {m.when}</small></div>)}
            <div ref={end} />
          </div>
          <form className="m-chat-f" onSubmit={(e) => { e.preventDefault(); if (!reply.trim()) return; sendMsg("kacper", reply.trim(), "student"); setReply(""); }}>
            <input className="inp" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Napisz wiadomość…" aria-label="Wiadomość" />
            <button className="btn small" disabled={!reply.trim()}>Wyślij</button>
          </form>
        </div>
      )}

      {!chat && (
        <button className="m-fab" onClick={() => setChat(true)} aria-label={`Czat z kadrami${unread ? `, ${unread} nowe` : ""}`}>
          <IcChat />{unread > 0 && <span className="m-badge">{unread}</span>}
        </button>
      )}

      <nav className="m-nav" aria-label="Nawigacja aplikacji">
        {TABS.map(([k, l, I]) => (
          <button key={k} className={tab === k ? "on" : undefined} onClick={() => go(k)} aria-current={tab === k ? "page" : undefined}>
            <I /><span>{l}</span>{k === "oferty" && open > 0 && <i className="m-dot" />}
          </button>
        ))}
      </nav>
    </>
  );
}
