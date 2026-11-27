"use client";

import { useMemo, useState } from "react";
import { COST_PER_HIRE, DEPTS, POSITIONS, SEASON_NOW, STEPS, YEARS, benchFor, candidatesFor, cohort, lastCall, onStep, slots, type Position, type Slot } from "@/lib/mock";
import { A } from "@/lib/router";
import { useStore } from "@/lib/store";
import { Avatar, Path, StayChip, StepChip, tys } from "./ui";
import WhereMap from "./WhereMap";

/**
 * Ostatni dzwonek stanowiska: najbliższe wolne miejsce, na które praktyka jeszcze zdąży.
 * Wolne miejsca, na które jest już za późno, liczymy osobno: tam zostaje rekrutacja z rynku.
 */
export function bell(pos: Position, all: Slot[]) {
  const open = all.filter((s) => s.pos.id === pos.id && !s.person).sort((a, b) => a.year - b.year);
  const late = open.filter((s) => lastCall(s.year) < SEASON_NOW).length;
  const next = open.find((s) => lastCall(s.year) >= SEASON_NOW);
  if (!next) return late ? { year: 9998, slotYear: 0, tone: "none" as const, late } : null;
  const y = lastCall(next.year);
  return { year: y, slotYear: next.year, tone: y === SEASON_NOW ? ("now" as const) : ("ok" as const), late };
}

export default function SuccessionPlan() {
  const { people, priority, togglePriority, openTasks, showTasks, addTask, say, openProfile } = useStore();
  const all = useMemo(() => slots(people), [people]);
  const [dept, setDept] = useState("");
  const [sel, setSel] = useState<{ pos: string; year: number } | null>(null);
  const [where, setWhere] = useState<{ pos: Position; year: number } | null>(null);
  const [offered, setOffered] = useState<Set<string>>(new Set());

  const positions = POSITIONS.filter((p) => !dept || p.dept === dept)
    .map((p) => ({ p, bell: bell(p, all) }))
    .sort((a, b) => (a.bell?.year ?? 9999) - (b.bell?.year ?? 9999) || Number(priority.has(b.p.id)) - Number(priority.has(a.p.id)));
  const visible = all.filter((s) => positions.some((x) => x.p.id === s.pos.id));
  const filled = visible.filter((s) => s.person).length;
  const cell = (pos: string, y: number) => visible.filter((s) => s.pos.id === pos && s.year === y);
  const selPos = POSITIONS.find((p) => p.id === sel?.pos);
  const selSlots = sel ? cell(sel.pos, sel.year) : [];
  const prio = selPos && priority.has(selPos.id);
  // Bilans: następcy, kandydaci w drodze (nieprzypisani z pasującym kierunkiem) i ilu brakuje na wolne miejsca.
  const balance = (pos: Position) => {
    const ss = visible.filter((s) => s.pos.id === pos.id);
    const filledN = ss.filter((s) => s.person).length;
    const openN = ss.length - filledN;
    const bench = benchFor(pos, people);
    return { total: ss.length, filled: filledN, open: openN, bench, missing: Math.max(openN - bench.length, 0) };
  };
  const benchAll = [...new Map(positions.flatMap(({ p }) => benchFor(p, people)).map((x) => [x.id, x])).values()];
  const missingAll = positions.reduce((a, { p }) => a + balance(p).missing, 0);

  const offer = (slot: Slot, pid: string) => {
    const p = people.find((x) => x.id === pid)!;
    setOffered(new Set(offered).add(pid));
    const pr = priority.has(slot.pos.id);
    addTask({
      person: pid, pos: slot.pos.id, slot: slot.id, due: "do 15.12", kind: "Oferta praktyki",
      why: `Kandydat na ${slot.pos.name.toLowerCase()}, ${slot.year}. ${p.home}, ${p.km} km.`, action: "Oferta płatnej praktyki", channel: "E-mail",
      message: `Cześć ${p.name.split(" ")[0]}! Mamy dla Ciebie płatną praktykę: ${slot.pos.name.toLowerCase()}, 1.07–31.08.2027, 5 200 zł brutto/mies.${pr ? " To stanowisko priorytetowe: nocleg gwarantowany, a po praktyce stypendium 2 000 zł/mies." : ""} Uczy ${slot.pos.master?.name ?? "doświadczony inżynier"}. Potwierdzisz do 15 grudnia? Dominika, kadry Warty`,
    });
    say(`Oferta dla: ${p.name}. Dodano do spraw stanowiska.`);
  };

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Plan sukcesji 2027–2034</span>
          <h1 className="title">Kto zastąpi odchodzących inżynierów</h1>
          <p className="lead">Każde zwalniane miejsce dostaje następcę z regionu. ⏰ to ostatni dzwonek: lato, w którym praktykant musi wejść do zakładu, żeby mistrz zdążył go nauczyć.</p>
        </div>
        <div className="row">
          <button className="btn" onClick={() => showTasks(null)}>Sprawy do wysłania <span className="badge">{openTasks.length}</span></button>
        </div>
      </div>

      <div className="stats">
        <div className="card stat"><span className="eyebrow">Zwalniane miejsca</span><b>{visible.length}</b><span className="sm muted">stanowiska inżynierskie do 2034</span></div>
        <div className="card stat ok"><span className="eyebrow">Następcy przypisani</span><b>{filled}</b><span className="sm muted">w programie, z mistrzem</span></div>
        <div className="card stat info"><span className="eyebrow">Kandydaci w drodze</span><b>{benchAll.length}</b><span className="sm muted">{benchAll.filter((p) => p.km <= 50).length} z nich mieszka do 50 km</span></div>
        <div className="card stat gap"><span className="eyebrow">Brakuje kandydatów</span><b>{missingAll}</b><span className="sm muted">wolnych miejsc bez nikogo w drodze</span></div>
      </div>

      <section className="card">
        <div className="card-h">
          <div className="seg" role="group" aria-label="Dział">
            {["", ...DEPTS].map((d) => <button key={d} className={dept === d ? "on" : undefined} onClick={() => setDept(d)}>{d || "Wszystkie"}</button>)}
          </div>
          <div className="legend">
            {STEPS.slice(1).map((s) => <span key={s.id}><i style={{ background: s.color }} />{s.short}</span>)}
            <span><i className="h" />luka</span>
          </div>
        </div>
        <div className="plan">
          <table>
            <thead>
              <tr>
                <th>Stanowisko i bilans</th>
                {YEARS.map((y) => <th key={y}><b>{y}</b>{cohort(y)}</th>)}
              </tr>
            </thead>
            <tbody>
              {positions.map(({ p, bell: b }) => {
                const tasks = openTasks.filter((t) => t.pos === p.id).length;
                const star = priority.has(p.id);
                return (
                  <tr key={p.id}>
                    <td className="pos">
                      <div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
                        <button className={`star${star ? " on" : ""}`} onClick={() => { togglePriority(p.id); say(star ? `${p.name}: zwykłe stanowisko` : `${p.name}: priorytet, wyższa oferta`); }}
                          aria-pressed={star} title={star ? "Stanowisko priorytetowe" : "Oznacz jako priorytetowe"}>★</button>
                        <b>{p.name}</b>
                      </div>
                      <span className="pos-meta">{p.dept} · mistrz: {p.master ? `${p.master.name}, ${p.master.years} lat` : "brak"}</span>
                      {(() => {
                        const bl = balance(p);
                        const parts = [{ n: bl.filled, c: "var(--lime)", t: "następcy" },
                          ...STEPS.slice(0, 4).map((st) => ({ n: bl.bench.filter((x) => x.step === st.id).length, c: st.color, t: st.short })),
                          { n: bl.missing, c: "var(--gap-line)", t: "brakuje" }].filter((x) => x.n > 0);
                        const sum = parts.reduce((a, x) => a + x.n, 0) || 1;
                        return (
                          <div className="bal" title={`${bl.total} miejsc: ${bl.filled} następców, ${bl.bench.length} kandydatów w drodze, ${bl.missing} brakuje`}>
                            <div className="bal-bar">{parts.map((x, i) => <i key={i} style={{ width: `${(x.n / sum) * 100}%`, background: x.c }} />)}</div>
                            <span className="xs"><b>{bl.total}</b> miejsc · <b className="okc">{bl.filled}</b> następców · <b className="infoc">{bl.bench.length}</b> w drodze{bl.missing ? <> · <b className="gapc">{bl.missing}</b> brakuje</> : null}</span>
                          </div>
                        );
                      })()}
                      <div className="row" style={{ gap: 4, marginTop: 4 }}>
                        {b && b.tone !== "none" && <span className={`chip bell ${b.tone}`} title={`Na miejsce ${b.slotYear}: praktyka musi ruszyć latem ${b.year}`}>⏰ {b.tone === "now" ? `teraz: lato ${b.year}` : `lato ${b.year}`}</span>}
                        {b && b.late > 0 && <span className="chip gap" title="Na te miejsca praktyka już nie zdąży: rekrutacja z rynku albo skrócone wdrożenie">{b.late} za późno → rynek</span>}
                        {tasks > 0 && <button className="chip info plainchip" onClick={() => showTasks(p.id)}>{tasks} {tasks === 1 ? "sprawa" : "sprawy"}</button>}
                      </div>
                    </td>
                    {YEARS.map((y) => {
                      const c = cell(p.id, y);
                      const on = sel?.pos === p.id && sel.year === y;
                      const hl = "";
                      if (!c.length) return <td key={y} className={hl}><div className="cell empty" aria-hidden="true">{b && b.tone !== "none" && b.year === y && <span className="bell-dot">⏰</span>}</div></td>;
                      return (
                        <td key={y} className={hl}>
                          <button className={`cell has${on ? " sel" : ""}`} onClick={() => setSel({ pos: p.id, year: y })}
                            aria-label={`${p.name}, ${y}: ${c.map((s) => s.person?.name ?? "luka").join(", ")}`}>
                            {c.map((s) => s.person ? (
                              <span key={s.id} className="succ" style={{ background: STEPS.find((x) => x.id === s.person!.step)!.color, color: onStep(s.person.step) }} title={s.person.name}>
                                {s.person.name.split(" ").map((w) => w[0]).join("")}
                              </span>
                            ) : <span key={s.id} className="hole" title="Luka">+</span>)}
                            {b && b.tone !== "none" && b.year === y && <span className="bell-dot">⏰</span>}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td>Luka w roku</td>
                {YEARS.map((y) => {
                  const ys = visible.filter((s) => s.year === y);
                  return <td key={y}>{ys.length ? <><b>{ys.filter((s) => !s.person).length}</b> z {ys.length}</> : "–"}</td>;
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <p className="xs muted">
        Bez nazwisk odchodzących: lata orientacyjne z kadr, decyzja o odejściu należy do pracownika. Mistrz jest dobrowolny, za dodatek. ★ stanowisko priorytetowe (długie wdrożenie, egzamin): wyższa oferta według regulaminu. Kandydaci to osoby z programu o pasującym kierunku. <A href="/program" className="link">Założenia i koszty</A>
      </p>

      {sel && selPos && (
        <>
          <div className="drawer-bg" onClick={() => setSel(null)} />
          <aside className="drawer" aria-label="Szczegóły miejsca">
            <div className="drawer-h">
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                <span className="eyebrow">Zwalniane miejsce · {sel.year} · {cohort(sel.year)}</span>
                <h2 className="title" style={{ fontSize: 22 }}>{prio && <span className="star on static">★</span>} {selPos.name}</h2>
                <span className="sm muted">{selPos.dept} · kierunki: {selPos.fields.join(", ")}</span>
              </div>
              <button className="x" onClick={() => setSel(null)} aria-label="Zamknij">×</button>
            </div>
            <div className="drawer-b">
              <div className={`box bellbox ${lastCall(sel.year) < SEASON_NOW ? "late" : ""}`}>
                <span className="eyebrow">⏰ Ostatni dzwonek: lato {lastCall(sel.year)}</span>
                <span className="sm">
                  {lastCall(sel.year) < SEASON_NOW
                    ? `Termin minął: praktyka w ${lastCall(sel.year)} już się nie odbędzie. Zostaje rekrutacja z rynku albo skrócone wdrożenie z mistrzem.`
                    : `Praktykant musi wejść do zakładu latem ${lastCall(sel.year)}, żeby ${selPos.master?.name ?? "mistrz"} zdążył go nauczyć przed ${sel.year}.`}
                </span>
              </div>

              <div className="box soft">
                <span className="eyebrow">Mistrz</span>
                {selPos.master ? (
                  <div className="master">
                    <span className="avatar">{selPos.master.name[0]}</span>
                    <div style={{ flex: 1 }}><b>{selPos.master.name}, {selPos.master.years} lat stażu</b><div className="sm muted">{selPos.master.role}</div></div>
                    <span className={`chip ${selPos.master.confirmed ? "ok" : "gap"}`}>{selPos.master.confirmed ? "potwierdził" : "do potwierdzenia"}</span>
                  </div>
                ) : <span className="sm">Nikt jeszcze nie zgłosił się na mistrza. Zapytaj kierownika działu.</span>}
              </div>

              {prio && (
                <div className="box prio">
                  <span className="eyebrow">★ Oferta priorytetowa</span>
                  <span className="sm">Stypendium 2 000 zł zamiast 1 500 zł/mies., gwarantowana praktyka z noclegiem, opłacone uprawnienia SEP. Kryterium w regulaminie: luka i wdrożenie dłuższe niż rok.</span>
                </div>
              )}

              {selSlots.map((s, i) => s.person ? (
                <div key={s.id} className="box">
                  <span className="eyebrow">Następca{selSlots.length > 1 ? ` · miejsce ${i + 1}` : ""}</span>
                  <button className="master plain" onClick={() => openProfile(s.person!.id)}>
                    <Avatar p={s.person} lg />
                    <div style={{ flex: 1, minWidth: 0, textAlign: "left" }}><b>{s.person.name}</b><div className="sm muted">{s.person.school} · {s.person.field} · dyplom {s.person.grad}</div></div>
                  </button>
                  <div className="row"><StepChip step={s.person.step} /><StayChip km={s.person.km} home={s.person.home} />{s.person.hire && <span className="chip ok">„zatrudniłbym”</span>}</div>
                  <Path step={s.person.step} />
                </div>
              ) : (
                <div key={s.id} className="box gapbox">
                  <div className="row"><span className="eyebrow" style={{ color: "var(--gap)" }}>Luka{selSlots.length > 1 ? ` · miejsce ${i + 1}` : ""}</span><span className="spacer" />
                    <button className="btn small ghost" onClick={() => setWhere({ pos: s.pos, year: s.year })}>Gdzie szukać →</button></div>
                  {(() => {
                    const cands = candidatesFor(s, new Set(), people);
                    if (!cands.length) return <span className="sm">Nikogo z tego rocznika w programie ({cohort(sel.year)}). Sprawdź „Gdzie szukać”.</span>;
                    return cands.map((p) => (
                      <div key={p.id} className="cand">
                        <button className="plain" onClick={() => openProfile(p.id)}><Avatar p={p} /></button>
                        <div className="cand-n"><b>{p.name}</b><span className="xs muted">{p.school} · {p.field} · dyplom {p.grad} · {p.home}, {p.km} km</span></div>
                        {offered.has(p.id) ? <span className="chip ok">w sprawach</span> : <button className="btn small" onClick={() => offer(s, p.id)}>Oferta praktyki</button>}
                      </div>
                    ));
                  })()}
                </div>
              ))}
              <span className="xs muted">Koszt programu na jednego zatrudnionego: ok. {tys(COST_PER_HIRE)}.</span>
            </div>
          </aside>
        </>
      )}
      {where && <WhereMap pos={where.pos} year={where.year} onClose={() => setWhere(null)} />}
    </>
  );
}
