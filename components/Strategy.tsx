"use client";

import { useState } from "react";
import { LEVEL, TODAY, type Person } from "@/lib/mock";
import { BIG_IDEA, CHANNELS, FOLLOWUPS, PERSONAS, PILLARS, RULES_DO, RULES_DONT, YEAR } from "@/lib/strategy";
import { useStore } from "@/lib/store";
import { Avatar, StepChip } from "./ui";

type View = "lejek" | "komunikaty" | "followup" | "praktyki";

const STAGES = [
  { n: 0, name: "Kontakt", goal: null, color: "#9dbbe6" },
  { n: 1, name: "Konkurs", goal: 30, color: "#5b8fd4" },
  { n: 2, name: "Praktyka", goal: 50, color: "#3a6fb8" },
  { n: 3, name: "Stypendium", goal: 40, color: "#1d4f8f" },
  { n: 4, name: "Etat", goal: 75, color: "#3f7a12" },
];
const KCOLOR = { uczelnia: "#1d4f8f", region: "#c2410c", zaklad: "#3f7a12", decyzja: "#8a5a00" } as const;
const KNAME = { uczelnia: "na uczelni", region: "w regionie", zaklad: "w zakładzie", decyzja: "decyzje" } as const;
const NOW_M = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"][+TODAY.slice(5, 7) - 1];

/** Kto czeka na follow-up: cisza, ostatni kontakt sprzed 2+ miesięcy albo tylko zapis kodem QR. */
function needsFollowUp(p: Person) {
  const m = p.lastWhen.match(/(\d+)\s*mies/);
  const months = m ? +m[1] : /rok/.test(p.lastWhen) ? 12 : 0;
  if (/cisza/i.test(p.last)) return "cisza po praktyce";
  if (months >= 2 && LEVEL[p.step] <= 1) return `ostatni kontakt ${p.lastWhen}`;
  return null;
}

/** Strategia komunikacji: lejek z liczbami z aplikacji, komunikaty, rytm roku, follow-upy, kanały i dobre praktyki. */
export default function Strategy() {
  const { people, events, messages, openTasks, showTasks, openProfile } = useStore();
  const [view, setView] = useState<View>("lejek");
  const reached = STAGES.map((s) => people.filter((p) => LEVEL[p.step] >= s.n).length);
  const local = people.filter((p) => p.km <= 50).length;
  const signups = events.filter((e) => e.date < TODAY && e.date >= `${+TODAY.slice(0, 4) - 1}${TODAY.slice(4)}`).reduce((a, e) => a + (e.attended ?? e.guests.filter((g) => g.present).length), 0);
  const sent = messages.filter((m) => m.from === "warta").length;
  const replied = new Set(messages.filter((m) => m.from === "student").map((m) => m.person)).size;
  const wrote = new Set(messages.filter((m) => m.from === "warta").map((m) => m.person)).size;
  const follow = people.map((p) => ({ p, why: needsFollowUp(p) })).filter((x) => x.why);

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Strategia komunikacji</span>
          <h1 className="title">Jak docieramy do studentów i prowadzimy ich do etatu</h1>
          <p className="lead">Szkic dla kadr: do kogo mówimy, co mówimy, kiedy i jakim kanałem, kiedy wracamy z follow-upem i jak to mierzymy. Kadry znają swoją praktykę najlepiej, więc to punkt startowy do dopasowania. Liczby liczą się na żywo z aplikacji.</p>
        </div>
      </div>

      <section className="card st-now">
        <div><span className="eyebrow">Kontakty w bazie</span><b>{people.length}</b><span className="xs muted">{Math.round((local / Math.max(people.length, 1)) * 100)}% mieszka do 50 km od zakładu</span></div>
        <div><span className="eyebrow">Na wydarzeniach</span><b>{signups}</b><span className="xs muted">uczestników w ostatnich 12 miesiącach</span></div>
        <div><span className="eyebrow">Odpisują</span><b>{wrote ? `${Math.round((replied / wrote) * 100)}%` : "–"}</b><span className="xs muted">{replied} z {wrote} {wrote === 1 ? "osoby" : "osób"}, do których napisaliśmy · {sent} {sent === 1 ? "wiadomość" : sent < 5 ? "wiadomości" : "wiadomości"}</span></div>
        <div><span className="eyebrow">Do follow-upu</span><b className={follow.length ? "gapc" : undefined}>{follow.length}</b><span className="xs muted">cisza albo kontakt sprzed 2+ miesięcy</span></div>
        <button className="plain st-tasks" onClick={() => showTasks(null)}><span className="eyebrow">Sprawy do wysłania</span><b>{openTasks.length}</b><span className="xs link">otwórz →</span></button>
      </section>

      <div className="seg" role="group" aria-label="Część strategii">
        {([["lejek", "Lejek i rytm roku"], ["komunikaty", "Komunikaty i odbiorcy"], ["followup", "Follow-upy i kanały"], ["praktyki", "Dobre praktyki i mierniki"]] as [View, string][]).map(([k, l]) => (
          <button key={k} className={view === k ? "on" : undefined} onClick={() => setView(k)}>{l}</button>
        ))}
      </div>

      {view === "lejek" && (
        <>
          <section className="card">
            <div className="card-h"><div className="stack" style={{ gap: 2 }}><h2 className="h2">Lejek: od pierwszego kontaktu do etatu</h2><span className="xs muted">ile osób z bazy doszło co najmniej do danego kroku · przejście do kolejnego kroku i cel</span></div></div>
            <div className="st-funnel">
              {STAGES.map((s, i) => {
                const conv = i ? Math.round((reached[i] / Math.max(reached[i - 1], 1)) * 100) : null;
                return (
                  <div key={s.n} className="st-f">
                    <div className="st-fbar" style={{ width: `${Math.max(8, (reached[i] / Math.max(reached[0], 1)) * 100)}%`, background: s.color }}><b>{reached[i]}</b></div>
                    <span className="st-fl"><b>{s.name}</b>{conv !== null && <span className="xs muted">{conv}% z poprzedniego · cel {s.goal}%</span>}</span>
                    {conv !== null && (reached[i] === 0 && s.n === 4 ? <span className="chip">pierwsze etaty po obronach 2027</span>
                      : <span className={`chip ${conv >= (s.goal ?? 0) ? "ok" : "gap"}`}>{conv >= (s.goal ?? 0) ? "w celu" : "poniżej celu"}</span>)}
                  </div>
                );
              })}
            </div>
            <p className="xs muted" style={{ margin: 0, padding: "0 22px 18px" }}>Cel etatu (75% stypendystów) to to samo założenie co w kosztorysie i symulatorze. Po pierwszym roku kadry kalibrują cele na własnych danych.</p>
          </section>

          <section className="card">
            <div className="card-h">
              <div className="stack" style={{ gap: 2 }}><h2 className="h2">Rytm roku akademickiego</h2><span className="xs muted">co robimy w każdym miesiącu · teraz: {NOW_M}</span></div>
              <div className="legend">{(Object.keys(KCOLOR) as (keyof typeof KCOLOR)[]).map((k) => <span key={k}><i style={{ background: KCOLOR[k] }} />{KNAME[k]}</span>)}</div>
            </div>
            <div className="st-year">
              {YEAR.map((y) => (
                <div key={y.m} className={`st-m${y.m === NOW_M ? " now" : ""}`} style={{ ["--k" as string]: KCOLOR[y.kind] }}>
                  <b><i className="st-dot" />{y.m}</b>
                  {y.what.map((w) => <span key={w} className="xs">{w}</span>)}
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {view === "komunikaty" && (
        <>
          <section className="card st-idea">
            <span className="eyebrow">Główny komunikat</span>
            <b>{BIG_IDEA.line}</b>
            <span className="sm muted">{BIG_IDEA.why}</span>
          </section>
          <div className="st-grid4">
            {PILLARS.map((p, i) => (
              <article key={p.name} className="card st-pillar">
                <span className="st-num">{i + 1}</span>
                <b>{p.name}</b>
                <span className="sm">{p.msg}</span>
                <ul>{p.proof.map((x) => <li key={x} className="xs">{x}</li>)}</ul>
              </article>
            ))}
          </div>
          <section className="card">
            <div className="card-h"><div className="stack" style={{ gap: 2 }}><h2 className="h2">Do kogo mówimy</h2><span className="xs muted">cztery grupy, każda w innym momencie drogi i z innym pytaniem w głowie</span></div></div>
            <div className="st-personas">
              {PERSONAS.map((p) => (
                <article key={p.name} className="st-persona">
                  <b>{p.name}</b>
                  <span className="xs muted">{p.who}</span>
                  <dl className="rdl tight">
                    <div><dt>Obchodzi go</dt><dd>{p.cares}</dd></div>
                    <div><dt>Mówimy</dt><dd>{p.message}</dd></div>
                    <div><dt>Kanał</dt><dd>{p.channel}</dd></div>
                    <div><dt>Unikamy</dt><dd>{p.avoid}</dd></div>
                  </dl>
                </article>
              ))}
            </div>
          </section>
        </>
      )}

      {view === "followup" && (
        <>
          <section className="card" style={{ overflowX: "auto" }}>
            <div className="card-h"><div className="stack" style={{ gap: 2 }}><h2 className="h2">Kiedy i jak wracamy do kandydata</h2><span className="xs muted">zdarzenie w aplikacji uruchamia gotową wiadomość w sprawach; kadry ją sprawdzają i wysyłają</span></div></div>
            <table className="people st-table" style={{ minWidth: 860 }}>
              <thead><tr><th>Gdy</th><th>Co robimy</th><th>Kiedy</th><th>Kanał</th><th>Przykład</th></tr></thead>
              <tbody>
                {FOLLOWUPS.map((f) => (
                  <tr key={f.trigger}><td><b className="sm">{f.trigger}</b></td><td className="sm">{f.action}</td><td className="sm">{f.when}</td><td className="xs muted">{f.channel}</td><td className="xs st-ex">{f.example}</td></tr>
                ))}
              </tbody>
            </table>
          </section>

          <div className="st-two">
            <section className="card">
              <div className="card-h"><div className="stack" style={{ gap: 2 }}><h2 className="h2">Teraz czekają na follow-up</h2><span className="xs muted">z bazy kandydatów: cisza albo ostatni kontakt sprzed 2+ miesięcy</span></div><span className="pc-n">{follow.length}</span></div>
              <div className="pad stack" style={{ gap: 6 }}>
                {follow.map(({ p, why }) => (
                  <button key={p.id} className="mini" onClick={() => openProfile(p.id)}>
                    <Avatar p={p} />
                    <span className="mini-t"><b>{p.name}</b><span>{p.school} · {why}</span></span>
                    <StepChip step={p.step} />
                  </button>
                ))}
                {!follow.length && <span className="sm muted">Nikt nie czeka. Dobra robota.</span>}
                <span className="xs muted">Klik otwiera profil: tam napiszesz wiadomość do aplikacji studenta.</span>
              </div>
            </section>
            <section className="card">
              <div className="card-h"><h2 className="h2">Kanały</h2></div>
              <div className="pad stack" style={{ gap: 10 }}>
                {CHANNELS.map((c) => (
                  <div key={c.name} className="st-ch">
                    <b className="sm">{c.name}</b>
                    <span className="xs muted">{c.for} · {c.often}</span>
                    <span className="xs">{c.how}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}

      {view === "praktyki" && (
        <>
          <div className="st-two">
            <section className="card pad stack" style={{ gap: 8 }}>
              <span className="eyebrow okc">Robimy</span>
              {RULES_DO.map((r) => <span key={r} className="sm check-li">{r}</span>)}
            </section>
            <section className="card pad stack" style={{ gap: 8 }}>
              <span className="eyebrow gapc">Nie robimy</span>
              {RULES_DONT.map((r) => <span key={r} className="sm check-li ko">{r}</span>)}
            </section>
          </div>
          <section className="card" style={{ overflowX: "auto" }}>
            <div className="card-h"><div className="stack" style={{ gap: 2 }}><h2 className="h2">Mierniki komunikacji</h2><span className="xs muted">co kadry sprawdzają raz w miesiącu; wartości „teraz” liczą się z aplikacji</span></div></div>
            <table className="people mtable" style={{ minWidth: 640 }}>
              <thead><tr><th>Miernik</th><th>Teraz</th><th>Cel na rok</th><th>Skąd dane</th></tr></thead>
              <tbody>
                <tr><td className="sm">Uczestnicy wydarzeń w roku</td><td><b>{signups}</b></td><td>120</td><td className="xs muted">obecność i zapisy kodem QR</td></tr>
                <tr><td className="sm">Osoby, które odpisały na wiadomość</td><td><b>{wrote ? `${Math.round((replied / wrote) * 100)}%` : "–"}</b></td><td>40%</td><td className="xs muted">wiadomości w aplikacji</td></tr>
                <tr><td className="sm">Przejście kontakt → konkurs</td><td><b>{Math.round((reached[1] / Math.max(reached[0], 1)) * 100)}%</b></td><td>30%</td><td className="xs muted">etapy w programie</td></tr>
                <tr><td className="sm">Kontakty z regionu (do 50 km)</td><td><b>{Math.round((local / Math.max(people.length, 1)) * 100)}%</b></td><td>70%</td><td className="xs muted">miejscowość rodzinna</td></tr>
                <tr><td className="sm">Sprawy czekające na wysłanie</td><td><b>{openTasks.length}</b></td><td>0 na koniec tygodnia</td><td className="xs muted">sprawy kadr</td></tr>
                <tr><td className="sm">Czas odpowiedzi kadr</td><td className="muted">–</td><td>do 24 godzin</td><td className="xs muted">do mierzenia po wdrożeniu (czat)</td></tr>
              </tbody>
            </table>
          </section>
        </>
      )}
    </>
  );
}
