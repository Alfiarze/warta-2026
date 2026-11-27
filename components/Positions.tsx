"use client";

import { useMemo, useState } from "react";
import { POSITIONS, STEPS, benchFor, slots, stepOf, type Person, type Position } from "@/lib/mock";
import { A } from "@/lib/router";
import { useStore } from "@/lib/store";
import { bell } from "./SuccessionPlan";
import { Avatar } from "./ui";
import WhereMap from "./WhereMap";

type Card = {
  pos: Position; years: { year: number; filled: boolean }[]; successors: Person[]; bench: Person[]; open: number;
  b: ReturnType<typeof bell>; pending: number; tasks: number; urgency: number;
};

/**
 * Widok „Stanowiska”: karta na każde stanowisko inżynierskie, z ludźmi i jedną akcją na teraz.
 * Tabela lat zostaje jako drugi widok (oś lat) dla planowania.
 */
export default function Positions() {
  const { people, priority, togglePriority, practices, openTasks, showTasks, addTask, say, openProfile } = useStore();
  const all = useMemo(() => slots(people), [people]);
  const [where, setWhere] = useState<Position | null>(null);
  const [sent, setSent] = useState<Set<string>>(new Set());

  const cards: Card[] = POSITIONS.map((pos) => {
    const ss = all.filter((s) => s.pos.id === pos.id).sort((a, b) => a.year - b.year);
    const bench = benchFor(pos, people).sort((a, b) => STEPS.findIndex((s) => s.id === b.step) - STEPS.findIndex((s) => s.id === a.step) || a.km - b.km);
    const b = bell(pos, all);
    const pending = practices.filter((pr) => pr.pos === pos.id).reduce((a, pr) => a + pr.proposals.filter((q) => q.status === "proposed").length, 0);
    const open = ss.filter((s) => !s.person).length;
    const urgency = (b?.tone === "now" ? 0 : b?.tone === "ok" ? 10 + (b.year - 2027) : 50) - (priority.has(pos.id) ? 1 : 0) - (open && !bench.length ? 2 : 0);
    return { pos, years: ss.map((s) => ({ year: s.year, filled: !!s.person })), successors: ss.flatMap((s) => (s.person ? [s.person] : [])), bench, open,
      b, pending, tasks: openTasks.filter((t) => t.pos === pos.id).length, urgency };
  }).sort((a, b) => a.urgency - b.urgency);

  const now = cards.filter((c) => c.b?.tone === "now" && c.open);
  const later = cards.filter((c) => !now.includes(c));
  const totalSlots = cards.reduce((a, c) => a + c.years.length, 0);
  const filled = cards.reduce((a, c) => a + c.successors.length, 0);
  const benchAll = new Set(cards.flatMap((c) => c.bench.map((p) => p.id))).size;

  const offer = (c: Card, p: Person) => {
    setSent(new Set(sent).add(`${c.pos.id}-${p.id}`));
    addTask({ person: p.id, pos: c.pos.id, due: "do 15.12", kind: "Oferta praktyki", why: `Kandydat na: ${c.pos.name.toLowerCase()}. ${p.home}, ${p.km} km.`,
      action: "Oferta płatnej praktyki", channel: "E-mail",
      message: `Cześć ${p.name.split(" ")[0]}! Mamy dla Ciebie płatną praktykę: ${c.pos.name.toLowerCase()}, lato 2027, 5 200 zł brutto/mies. Uczy ${c.pos.master?.name ?? "doświadczony inżynier"}. Potwierdzisz do 15 grudnia? Dominika, kadry Warty` });
    say(`Oferta dla: ${p.name}. Wiadomość czeka w sprawach.`);
  };

  const render = (c: Card) => {
    const star = priority.has(c.pos.id);
    const next = c.years.find((y) => !y.filled);
    const top = c.bench[0];
    return (
      <article key={c.pos.id} className={`card poscard${c.b?.tone === "now" && c.open ? " urgent" : ""}`}>
        <header className="poscard-h">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
              <button className={`star${star ? " on" : ""}`} onClick={() => togglePriority(c.pos.id)} aria-pressed={star} title="Stanowisko priorytetowe">★</button>
              <h3 className="h2">{c.pos.name}</h3>
            </div>
            <span className="sm muted">{c.pos.dept} · {c.pos.fields.join(", ")}</span>
          </div>
          <div className="years" aria-label="Lata, w których zwalniają się miejsca">
            {c.years.map((y, i) => <span key={i} className={`yr ${y.filled ? "ok" : "open"}`} title={y.filled ? "ma następcę" : "bez następcy"}>{y.year}</span>)}
          </div>
        </header>

        <div className="poscard-b">
          <div className="pc-col">
            <span className="eyebrow">Mistrz</span>
            {c.pos.master ? <span className="sm"><b>{c.pos.master.name}</b>, {c.pos.master.years} lat stażu{c.pos.master.confirmed ? "" : " · do potwierdzenia"}</span> : <span className="sm gapc">brak, zapytaj kierownika działu</span>}
          </div>
          <div className="pc-col">
            <span className="eyebrow">Następcy · {c.successors.length} z {c.years.length}</span>
            <div className="faces">
              {c.successors.map((p) => (
                <button key={p.id} className="face" onClick={() => openProfile(p.id)} title={`${p.name} · ${stepOf(p.step).short}`}>
                  <Avatar p={p} /><span><b>{p.name.split(" ")[0]}</b><small>{stepOf(p.step).short}</small></span>
                </button>
              ))}
              {!c.successors.length && <span className="sm muted">jeszcze nikt</span>}
            </div>
          </div>
          <div className="pc-col">
            <span className="eyebrow">Kandydaci w drodze · {c.bench.length}</span>
            <div className="faces">
              {c.bench.slice(0, 3).map((p) => (
                <button key={p.id} className="face" onClick={() => openProfile(p.id)} title={`${p.name} · ${p.school} · dyplom ${p.grad}`}>
                  <Avatar p={p} /><span><b>{p.name.split(" ")[0]}</b><small>{p.home}, {p.km} km</small></span>
                </button>
              ))}
              {c.bench.length > 3 && <A href="/kandydaci" className="more">+{c.bench.length - 3}</A>}
              {!c.bench.length && <span className="sm gapc">nikogo w programie</span>}
            </div>
          </div>
        </div>

        <footer className="poscard-f">
          <span className="sm">
            {!c.open ? <>Wszystkie miejsca mają następców.</>
              : c.b?.tone === "now" ? <>⏰ <b>Do lata 2027</b> trzeba przyjąć praktykanta na miejsce z {c.b.slotYear}.</>
                : c.b?.tone === "ok" ? <>⏰ Praktykant na miejsce z {c.b.slotYear} najpóźniej latem {c.b.year}.</>
                  : <>Na najbliższe miejsce ({next?.year}) praktyka nie zdąży: rekrutacja z rynku.</>}
          </span>
          <span className="spacer" />
          {c.tasks > 0 && <button className="chip info plainchip" onClick={() => showTasks(c.pos.id)}>{c.tasks} {c.tasks === 1 ? "wiadomość czeka" : "wiadomości czekają"}</button>}
          {c.open > 0 && (c.pending > 0
            ? <A href="/program" className="btn small">Propozycje uczelni: {c.pending}</A>
            : top ? (sent.has(`${c.pos.id}-${top.id}`) ? <span className="chip ok">oferta dla: {top.name.split(" ")[0]}</span>
              : <button className="btn small" onClick={() => offer(c, top)}>Wyślij ofertę: {top.name.split(" ")[0]}</button>)
              : <button className="btn small ghost" onClick={() => setWhere(c.pos)}>Gdzie szukać →</button>)}
        </footer>
      </article>
    );
  };

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Stanowiska inżynierskie · 2027–2034</span>
          <h1 className="title">Kogo potrzebujemy i kogo już mamy</h1>
          <p className="lead">
            Do 2034 zwolni się <b>{totalSlots}</b> miejsc inżynierskich. Na <b className="okc">{filled}</b> mamy następców, a w programie jest <b className="infoc">{benchAll}</b> kandydatów w drodze.
            {now.length > 0 && <> W tym roku trzeba ruszyć <b className="gapc">{now.length} stanowiska</b>: ostatni moment na praktykę to lato 2027.</>}
          </p>
        </div>
        <button className="btn" onClick={() => showTasks(null)}>Sprawy do wysłania <span className="badge">{openTasks.length}</span></button>
      </div>

      {now.length > 0 && (
        <section className="stack" style={{ gap: 12 }}>
          <span className="eyebrow gapc">Teraz · praktyka latem 2027</span>
          {now.map(render)}
        </section>
      )}
      <section className="stack" style={{ gap: 12 }}>
        <span className="eyebrow">Później</span>
        {later.map(render)}
      </section>
      {where && <WhereMap pos={where} year={Math.max(...Object.keys(where.out).map(Number))} onClose={() => setWhere(null)} />}
    </>
  );
}
