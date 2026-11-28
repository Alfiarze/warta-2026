"use client";

import { useMemo, useState } from "react";
import { CRITERIA0, GROUPS, KNOCKOUTS, PROFILES, THRESH0, VERDICT, aiKey, promptFor, rankBy, type Criterion, type Group, type Profile } from "@/lib/criteria";
import { POS_SHORT, slots } from "@/lib/mock";
import { useStore } from "@/lib/store";
import { Avatar } from "./ui";
import { useAiMatch } from "./useAiMatch";

const GCOLOR: Record<Group, string> = { kompetencje: "#1d4f8f", zaangazowanie: "#5b8fd4", zostanie: "#3f7a12", termin: "#c2410c" };

/** Kryteria dopasowania: karta ocen dla modelu językowego, wagi i opisy do edycji, podgląd na kandydacie. */
export default function Criteria() {
  const { criteria, setCriteria, thresh, setThresh, people, positions, openProfile } = useStore();
  const [prof, setProf] = useState<Profile>("zast");
  const [edit, setEdit] = useState<string | null>(null);
  const open = useMemo(() => slots(people, positions).filter((s) => !s.person), [people, positions]);
  const [slotId, setSlotId] = useState<string>(() => open.find((s) => s.id.startsWith("aur-2030"))?.id ?? open[0]?.id ?? "");
  const slot = open.find((s) => s.id === slotId) ?? open[0];
  const ai = useAiMatch();
  const ranked = useMemo(() => (slot ? rankBy(slot, people, criteria, prof, thresh, ai.scores) : []), [slot, people, criteria, prof, thresh, ai.scores]);
  const [who, setWho] = useState<string | null>(null);
  const cur = ranked.find((r) => r.p.id === who) ?? ranked[0];
  const curAi = cur && slot ? ai.scores[aiKey(slot.pos.id, cur.p.id)] : undefined;
  const aiW = criteria.filter((c) => c.by === "ai").reduce((a, c) => a + c.w[prof], 0);
  const sum = criteria.reduce((a, c) => a + c.w[prof], 0);

  const patch = (id: string, f: (c: Criterion) => Criterion) => setCriteria(criteria.map((c) => (c.id === id ? f(c) : c)));
  const setW = (id: string, v: number) => patch(id, (c) => ({ ...c, w: { ...c.w, [prof]: Math.max(0, Math.min(40, v)) } }));

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Kryteria dopasowania</span>
          <h1 className="title">Jak oceniamy, kto pasuje na miejsce</h1>
          <p className="lead">Twarde dane (odległość w km, etap, ocenę opiekuna, uprawnienia, rok dyplomu) liczy algorytm. To, co wymaga zrozumienia tekstu (czy kierunek i koło naukowe pasują do stanowiska, zaangażowanie, motywacja), ocenia model językowy na podstawie historii i notatek. Każde kryterium ma 0–10 punktów, wagi sumują się do 100. Zmień wagę albo opis, a ranking przeliczy się od razu.</p>
        </div>
        <div className="seg" role="group" aria-label="Rodzaj miejsca">
          {(Object.keys(PROFILES) as Profile[]).map((k) => <button key={k} className={prof === k ? "on" : undefined} onClick={() => setProf(k)}>{PROFILES[k].name}</button>)}
        </div>
      </div>

      <div className="crit">
        <div className="stack" style={{ gap: 18 }}>
          {(Object.keys(GROUPS) as Group[]).map((g) => {
            const list = criteria.filter((c) => c.group === g);
            const gw = list.reduce((a, c) => a + c.w[prof], 0);
            return (
              <section key={g} className="stack" style={{ gap: 10 }}>
                <div className="crit-gh"><i style={{ background: GCOLOR[g] }} /><b>{GROUPS[g].name}</b><span className="xs muted">{GROUPS[g].hint}</span><span className="spacer" /><span className="pc-n">{gw} pkt</span></div>
                {list.map((c) => {
                  const ed = edit === c.id;
                  return (
                    <article key={c.id} className={`card crit-c${ed ? " ed" : ""}`}>
                      <header className="crit-h">
                        <div className="stack" style={{ gap: 2, flex: 1, minWidth: 0 }}>
                          {ed ? <input className="inp crit-in b" value={c.name} onChange={(e) => patch(c.id, (x) => ({ ...x, name: e.target.value }))} aria-label="Nazwa kryterium" />
                            : <span className="row" style={{ gap: 8 }}><b>{c.name}</b>{c.by === "ai" ? <span className="chip ai">✦ ocenia AI</span> : <span className="chip">liczy algorytm</span>}</span>}
                          {ed ? <input className="inp crit-in" value={c.what} onChange={(e) => patch(c.id, (x) => ({ ...x, what: e.target.value }))} aria-label="Opis kryterium" />
                            : <span className="sm muted">{c.what}</span>}
                        </div>
                        <div className="wstep" aria-label={`Waga: ${c.w[prof]} punktów`}>
                          <button onClick={() => setW(c.id, c.w[prof] - 1)} aria-label="Mniej">−</button>
                          <span><b>{c.w[prof]}</b><small>pkt</small></span>
                          <button onClick={() => setW(c.id, c.w[prof] + 1)} aria-label="Więcej">+</button>
                        </div>
                      </header>
                      <ol className="lv">
                        {[...c.levels].sort((a, b) => b.pts - a.pts).map((l, i) => (
                          <li key={i}>
                            <span className="lv-p" style={{ ["--a" as string]: l.pts / 10, ["--g" as string]: GCOLOR[g] }}>{l.pts}</span>
                            {ed ? <input className="inp crit-in" value={l.text} onChange={(e) => patch(c.id, (x) => ({ ...x, levels: x.levels.map((y) => (y === l ? { ...y, text: e.target.value } : y)) }))} aria-label={`Opis poziomu ${l.pts}`} />
                              : <span className="sm">{l.text}</span>}
                          </li>
                        ))}
                      </ol>
                      <footer className="crit-f">
                        <span className="xs muted">Dane: {c.source}</span>
                        <span className="spacer" />
                        <button className="link" onClick={() => setEdit(ed ? null : c.id)}>{ed ? "Gotowe" : "Edytuj opis"}</button>
                      </footer>
                    </article>
                  );
                })}
              </section>
            );
          })}
        </div>

        <aside className="crit-side">
          <section className="card pad stack" style={{ gap: 10 }}>
            <div className="row"><span className="eyebrow">Suma wag</span><span className="spacer" /><b className={sum === 100 ? "okc" : "gapc"}>{sum} / 100</b></div>
            <div className="wbar">{criteria.map((c) => <i key={c.id} title={`${c.name}: ${c.w[prof]}`} style={{ flex: c.w[prof], background: GCOLOR[c.group] }} />)}</div>
            <div className="wleg">{(Object.keys(GROUPS) as Group[]).map((g) => <span key={g}><i style={{ background: GCOLOR[g] }} />{GROUPS[g].name} {criteria.filter((c) => c.group === g).reduce((a, c) => a + c.w[prof], 0)}</span>)}</div>
            <span className="xs muted">Ocenia AI: <b>{aiW} pkt</b> · liczy algorytm: <b>{sum - aiW} pkt</b></span>
            {sum !== 100 && <span className="xs muted">Wynik i tak jest w skali 0–100: punkty przeliczamy proporcjonalnie do sumy wag.</span>}
            <div className="row" style={{ gap: 8 }}>
              <label className="field thr">Pasuje od<input type="number" value={thresh.fit} onChange={(e) => setThresh({ ...thresh, fit: +e.target.value })} /></label>
              <label className="field thr">Do rozważenia od<input type="number" value={thresh.maybe} onChange={(e) => setThresh({ ...thresh, maybe: +e.target.value })} /></label>
            </div>
            <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => { setCriteria(CRITERIA0); setThresh(THRESH0); }}>Przywróć ustawienia domyślne</button>
          </section>

          <section className="card crit-try">
            <div className="card-h">
              <h2 className="h2">Sprawdź na kandydacie</h2>
              <button className="btn small ai" disabled={!ai.ready || ai.busy || !slot || !ranked.length} onClick={() => slot && ai.run(slot.pos, ranked.slice(0, 6).map((r) => r.p))}
                title={ai.ready === false ? "Ocena AI działa na serwerze z kluczem ANTHROPIC_API_KEY" : undefined}>
                {ai.busy ? "AI ocenia…" : "✦ Oceń przez AI"}
              </button>
            </div>
            <div className="pad stack" style={{ gap: 10 }}>
              <label className="field">Wolne miejsce
                <select value={slot?.id ?? ""} onChange={(e) => { setSlotId(e.target.value); setWho(null); }}>
                  {open.map((s) => <option key={s.id} value={s.id}>{POS_SHORT[s.pos.id] ?? s.pos.name}, {s.year}</option>)}
                </select>
              </label>
              <div className="try-l">
                {ranked.slice(0, 5).map(({ p, e }) => (
                  <button key={p.id} className={`try-r${cur?.p.id === p.id ? " on" : ""}`} onClick={() => setWho(p.id)}>
                    <Avatar p={p} /><span className="mini-t"><b>{p.name}</b><span>{p.school} · {p.km} km · dyplom {p.grad}</span></span>
                    <span className={`vscore ${e.verdict}`}>{e.total}</span>
                  </button>
                ))}
                {!ranked.length && <span className="sm muted">Brak kandydatów z pasującym kierunkiem i dyplomem na czas.</span>}
              </div>
              {cur && (
                <div className="stack" style={{ gap: 8 }}>
                  <div className="row">
                    <button className="plain" onClick={() => openProfile(cur.p.id)}><b className="sm">{cur.p.name}</b></button>
                    <span className="spacer" /><span className={`chip v-${cur.e.verdict}`}>{cur.e.total} pkt · {VERDICT[cur.e.verdict]}</span>
                  </div>
                  {cur.e.parts.map((x) => (
                    <div key={x.c.id} className="brk" title={x.why ?? x.level?.text}>
                      <span className="xs"><i className={`src ${x.src}`}>{x.src === "ai" ? "AI" : x.src === "alg" ? "alg" : "szac."}</i>{x.c.name}</span>
                      <span className="brk-bar"><i style={{ width: `${x.pts * 10}%`, background: GCOLOR[x.c.group] }} /></span>
                      <span className="xs"><b>{x.pts}</b>/10</span>
                    </div>
                  ))}
                  {curAi ? (
                    <div className="aibox">
                      <span className="eyebrow">✦ Uzasadnienie AI</span>
                      {cur.e.parts.filter((x) => x.src === "ai").map((x) => <span key={x.c.id} className="xs"><b>{x.c.name}:</b> {x.why}</span>)}
                      {curAi.check && <span className="xs"><b>Do sprawdzenia w rozmowie:</b> {curAi.check}</span>}
                    </div>
                  ) : (
                    <span className="xs muted">{ai.ready === false ? "Kryteria AI liczymy teraz szacunkowo regułami (szac.). Na serwerze z kluczem ANTHROPIC_API_KEY ocenia je Claude." : "Kryteria AI to na razie szacunek regułami (szac.). Kliknij „Oceń przez AI”."}</span>
                  )}
                </div>
              )}
            </div>
          </section>

          <section className="card pad stack" style={{ gap: 6 }}>
            <span className="eyebrow">Wykluczenia</span>
            {KNOCKOUTS.map((k) => <span key={k} className="sm check-li ko">{k}</span>)}
          </section>

          <details className="card crit-prompt">
            <summary><b className="sm">Instrukcja dla modelu</b><span className="xs muted">budowana z tej karty</span></summary>
            <pre>{promptFor(criteria, prof, thresh)}</pre>
          </details>
        </aside>
      </div>
    </>
  );
}
