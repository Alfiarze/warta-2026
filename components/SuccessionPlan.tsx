"use client";

import { useEffect, useMemo, useState } from "react";
import { COST_PER_HIRE, COST_TOTAL, DEPTS, STEPS, YEARS, cohort, onStep, slots, type Person, type Slot } from "@/lib/mock";
import { taskRequest, useAutoDraft } from "@/lib/ai";
import { VERDICT, aiKey, rankBy } from "@/lib/criteria";
import { useAiMatch } from "./useAiMatch";
import { A } from "@/lib/router";
import { useStore } from "@/lib/store";
import PersonTile from "./PersonTile";
import { tys } from "./ui";
import YearView from "./YearView";
import TeamPlan from "./TeamPlan";
import { KIND } from "@/lib/changes";

const IconYear = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h16M4 12h10M4 17h6" /><circle cx="18" cy="16" r="3" /></svg>);
const IconChange = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="8" r="3" /><path d="M2.5 19c.6-3.3 2.8-5.2 5.5-5.2M16 4v8M12 8h8M14 19h7" /></svg>);
const IconTable = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M9 4v16" /></svg>);

const shortPl = (iso: string) => iso.split("-").reverse().join(".");
const lata = (n: number) => (n === 1 ? "rok" : n >= 2 && n <= 4 ? "lata" : "lat");

/** Zakładka w czasie: ile lat następca pracuje z mistrzem, zanim miejsce się zwolni. */
function Overlap({ year, people, free }: { year: number; people: Person[]; free: number }) {
  const y0 = 2026;
  const cols = Array.from({ length: year - y0 + 1 }, (_, i) => y0 + i);
  const col = (y: number) => Math.max(y, y0) - y0 + 1;
  return (
    <div className="ovl-t" style={{ gridTemplateColumns: `104px repeat(${cols.length}, minmax(0, 1fr))` }}>
      <span />
      {cols.map((y) => <span key={y} className={`ovl-y${y === year ? " out" : ""}`}>{y}</span>)}
      {people.map((p) => {
        const n = Math.max(0, year - Math.max(p.grad, y0 + 1));
        return [
          <span key={p.id + "l"} className="ovl-l">{p.name.split(" ")[0]}<small className={n >= 1 ? "okc" : "gapc"}>{n ? `${n} ${lata(n)} z mistrzem` : "bez zakładki"}</small></span>,
          p.grad > y0 && <i key={p.id + "s"} className="ovl-bar study" style={{ gridColumn: `${col(y0) + 1} / ${col(Math.min(p.grad, year)) + 1}` }}title="studia" />,
          n > 0 && <i key={p.id + "w"} className="ovl-bar work" style={{ gridColumn: `${col(year - n) + 1} / ${col(year) + 1}` }}title="wspólna praca z mistrzem" />,
          <i key={p.id + "o"} className="ovl-bar out" style={{ gridColumn: `${col(year) + 1} / ${col(year) + 2}` }}title="odejście ze stanowiska" />,
        ];
      })}
      {free > 0 && [
        <span key="fl" className="ovl-l">Wolne<small className="gapc">start najpóźniej {Math.max(year - 2, y0 + 1)}</small></span>,
        <i key="fw" className="ovl-bar win" style={{ gridColumn: `${col(Math.max(year - 2, y0 + 1)) + 1} / ${col(year) + 1}` }}title="okno na wspólną pracę" />,
      ]}
      <span className="ovl-leg xs"><span><i className="study" />studia</span><span><i className="work" />wspólna praca z mistrzem</span>{free > 0 && <span><i className="win" />okno na start</span>}<span><i className="out" />odejście</span></span>
      <span className="ovl-note xs muted">Cel: następca pracuje z mistrzem 1–2 lata, zanim stanowisko się zwolni. Gdy to się nie da, mistrz uczy na praktyce i podczas stypendium.</span>
    </div>
  );
}

export default function SuccessionPlan() {
  const { people, addTask, showTasks, say, tasks, done, positions: POSITIONS, staffMeta, criteria, thresh, changes, tasksOpen, profile } = useStore();
  const autoDraft = useAutoDraft();
  const all = useMemo(() => slots(people, POSITIONS), [people, POSITIONS]);
  const [dept, setDept] = useState("");
  const [view, setView] = useState<"rok" | "tabela" | "zmiany">("tabela");
  const [sel, setSel] = useState<{ pos: string; year: number } | null>(null);
  // Esc zamyka szufladę miejsca, chyba że nad nią są otwarte sprawy albo profil (wtedy Esc zamyka najpierw je).
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && tasksOpen === false && !profile) setSel(null); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [tasksOpen, profile]);

  const positions = POSITIONS.filter((p) => !dept || p.dept === dept);
  const visible = all.filter((s) => positions.includes(s.pos));
  const filled = visible.filter((s) => s.person).length;
  const cell = (pos: string, year: number) => visible.filter((s) => s.pos.id === pos && s.year === year);
  const selPos = POSITIONS.find((p) => p.id === sel?.pos);
  const selSlots = sel ? cell(sel.pos, sel.year) : [];
  const selOpen = selSlots.filter((s) => !s.person);
  const ai = useAiMatch();
  const prof = selOpen[0]?.kind === "nowe" ? "nowe" : "zast";
  const scored = selOpen[0] ? rankBy(selOpen[0], people, criteria, prof, thresh, ai.scores) : [];
  const selChanges = sel ? changes.filter((c) => c.status === "accepted" && c.pos === sel.pos && c.year === sel.year) : [];
  const selNew = selSlots.filter((s) => s.kind === "nowe");
  const nNew = visible.filter((s) => s.kind === "nowe").length;
  const aiOf = (p: Person) => (selPos ? ai.scores[aiKey(selPos.id, p.id)] : undefined);
  const ranked = scored.map((r) => r.p);
  const evalOf = (p: Person) => scored.find((r) => r.p.id === p.id)!.e;
  const hasMsg = (p: Person) => tasks.some((t) => t.person === p.id && !done.has(t.id));

  const message = (s: Slot, p: Person) => {
    if (!hasMsg(p)) {
      const t = { person: p.id, pos: s.pos.id, slot: s.id, due: "w tym miesiącu", kind: "Kandydat na następcę", why: `Pasuje do: ${s.pos.name.toLowerCase()}, ${s.year}. ${p.home}, ${p.km} km.`,
        action: "Zaproszenie do programu", channel: "E-mail" as const,
        message: `Cześć ${p.name.split(" ")[0]}! Szukamy na przyszłość ${s.pos.name.toLowerCase()}a z okolicy. ${p.step === "pula" ? "Zapraszamy do konkursu projektowego na Twojej uczelni" : p.step === "projekt" ? "Proponujemy płatną praktykę latem 2027 (5 200 zł brutto/mies.)" : "Chcemy porozmawiać o stypendium i etacie po obronie"}. Uczy ${s.pos.master?.name ?? "doświadczony inżynier"}. Odezwiesz się? Dominika, kadry Warty` };
      const id = addTask(t);
      // Szablon wyżej podpowiada agentowi kolejny krok; agent dopasowuje treść do osoby.
      autoDraft(id, taskRequest({ ...t, id }, p, POSITIONS, { current: t.message, instruction: "Napisz tę wiadomość od nowa pod tę osobę: użyj jednego konkretu z jej historii." }));
      say(`Wiadomość dla: ${p.name} czeka w sprawach`);
    }
    showTasks(s.pos.id);
  };

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Plan sukcesji 2027–2034</span>
          <h1 className="title">Kto zastąpi odchodzących inżynierów</h1>
          <p className="lead">Każde zwalniane miejsce dostaje następcę z regionu, budowanego od studiów. Uczy go doświadczony inżynier, zanim odejdzie.</p>
        </div>
      </div>

      <div className="stats">
        <div className="card stat"><span className="eyebrow">Miejsca do obsadzenia</span><b>{visible.length}</b><span className="sm muted">{nNew ? `${visible.length - nNew} po odejściach + ${nNew} nowe` : "stanowiska inżynierskie do 2034"} · <A href="/pracownicy" className="link">z eksportu kadr {shortPl(staffMeta.date)}</A></span></div>
        <div className="card stat ok"><span className="eyebrow">Obsadzone</span><b>{filled}</b><span className="sm muted">mają następcę z programu</span></div>
        <div className="card stat gap"><span className="eyebrow">Wolne</span><b>{visible.length - filled}</b><span className="sm muted">miejsc bez następcy</span></div>
        <div className="card stat dark"><span className="eyebrow">Koszt programu</span><b>{tys(COST_TOTAL)}</b><span className="sm muted">rocznie · ok. {tys(COST_PER_HIRE)} na zatrudnionego inżyniera</span></div>
      </div>

      <div className="viewtabs">
        <div className="viewtabs-l" role="tablist" aria-label="Widok planu">
          <button role="tab" aria-selected={view === "tabela"} className={view === "tabela" ? "on" : undefined} onClick={() => setView("tabela")}>
            <IconTable /><span><b>Tabela stanowisk</b><small>braki 2027–2034</small></span>
          </button>
          <button role="tab" aria-selected={view === "rok"} className={view === "rok" ? "on" : undefined} onClick={() => setView("rok")}>
            <IconYear /><span><b>Rok po roku</b><small>kto odchodzi, kto zastąpi</small></span>
          </button>
          <button role="tab" aria-selected={view === "zmiany"} className={view === "zmiany" ? "on" : undefined} onClick={() => setView("zmiany")}>
            <IconChange /><span><b>Zmiany w zespole</b><small>automatyzacja i rozwój</small></span>
          </button>
        </div>
        <div className="seg" role="group" aria-label="Dział">
          {["", ...DEPTS].map((d) => <button key={d} className={dept === d ? "on" : undefined} onClick={() => setDept(d)}>{d || "Wszystkie"}</button>)}
        </div>
      </div>

      {view === "zmiany" ? <TeamPlan onSlot={(pos, year) => setSel({ pos, year })} /> : view === "rok" ? <YearView slots={visible} onSlot={(pos, year) => setSel({ pos, year })} /> : (
        <section className="card">
          <div className="card-h">
            <span className="sm muted plan-hint">Kliknij kółko, żeby zobaczyć miejsce i kandydatów.</span>
            <div className="legend">
              {STEPS.slice(1).map((st) => <span key={st.id}><i style={{ background: st.color }} />{st.short}</span>)}
              <span><i className="h" />wolne miejsca</span>
              <span><i className="h nowe" />nowe miejsca</span>
              <span><i className="h cutl" />bez zastępstwa</span>
            </div>
          </div>
          <div className="plan">
            <table>
              <thead><tr><th>Stanowisko</th>{YEARS.map((y) => <th key={y}><b>{y}</b>{cohort(y)}</th>)}</tr></thead>
              <tbody>
                {positions.map((p) => (
                  <tr key={p.id}>
                    <td className="pos"><b>{p.name}{p.isNew && <span className="chip ok" style={{ marginLeft: 6, height: 20 }}>nowe</span>}</b><span>{p.dept} · {p.isNew ? "nowe stanowisko z planu zmian" : `mistrz: ${p.master ? `${p.master.name}, ${p.master.years} lat` : "brak"}`}</span></td>
                    {YEARS.map((y) => {
                      const c = cell(p.id, y);
                      const cutN = p.cut?.[y] ?? 0;
                      const cutWhy = changes.filter((x) => x.status === "accepted" && x.pos === p.id && x.year === y && x.kind !== "nowe").map((x) => `${KIND[x.kind].name}: ${x.title}`).join("\n");
                      if (!c.length && !cutN) return <td key={y}><div className="cell empty" aria-hidden="true" /></td>;
                      if (!c.length) return <td key={y}><div className="cell"><span className="cutm" title={cutWhy}>−</span></div></td>;
                      const free = c.filter((s) => !s.person && s.kind !== "nowe").length;
                      const freeNew = c.filter((s) => !s.person && s.kind === "nowe").length;
                      const on = sel?.pos === p.id && sel.year === y;
                      return (
                        <td key={y}>
                          <button className={`cell has${on ? " sel" : ""}`} onClick={() => setSel({ pos: p.id, year: y })} aria-label={`${p.name}, ${y}: wolne ${free} z ${c.length}`}>
                            {c.filter((s) => s.person).map((s) => (
                              <span key={s.id} className="succ" style={{ background: STEPS.find((x) => x.id === s.person!.step)!.color, color: onStep(s.person!.step) }} title={s.person!.name}>
                                {s.person!.name.split(" ").map((w) => w[0]).join("")}
                              </span>
                            ))}
                            {free > 0 && <span className="hole" title={`${free} ${free === 1 ? "wolne miejsce" : "wolne miejsca"}`}>+</span>}
                            {freeNew > 0 && <span className="hole nowe" title={`${freeNew} ${freeNew === 1 ? "nowe miejsce" : "nowe miejsca"}`}>+</span>}
                            {cutN > 0 && <span className="cutm" title={cutWhy}>−</span>}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Wolne w roku</td>
                  {YEARS.map((y) => {
                    const ys = visible.filter((s) => s.year === y);
                    return <td key={y}>{ys.length ? <><b>{ys.filter((s) => !s.person).length}</b> z {ys.length}</> : "–"}</td>;
                  })}
                </tr>
              </tfoot>
            </table>
          </div>
          {/* Telefon: zamiast szerokiej tabeli lista stanowisk, a w niej tylko lata z miejscami (bez przewijania w bok). */}
          <div className="plan-m">
            {positions.map((p) => {
              const ys = YEARS.filter((y) => cell(p.id, y).length || p.cut?.[y]);
              if (!ys.length) return null;
              return (
                <div key={p.id} className="pm-row">
                  <div className="pm-h"><b>{p.name}</b>{p.isNew && <span className="chip ok">nowe</span>}<span className="xs muted">{p.isNew ? "nowe stanowisko" : p.master ? `mistrz: ${p.master.name}` : "bez mistrza"}</span></div>
                  <div className="pm-years">
                    {ys.map((y) => {
                      const c = cell(p.id, y);
                      return (
                        <button key={y} className="pm-y" onClick={() => c.length && setSel({ pos: p.id, year: y })} disabled={!c.length}>
                          <span className="pm-yl">{y}</span>
                          {c.map((x) => x.person
                            ? <span key={x.id} className="succ" style={{ background: STEPS.find((st) => st.id === x.person!.step)!.color, color: onStep(x.person!.step) }}>{x.person.name.split(" ").map((w) => w[0]).join("")}</span>
                            : <span key={x.id} className={`hole${x.kind === "nowe" ? " nowe" : ""}`}>+</span>)}
                          {(p.cut?.[y] ?? 0) > 0 && <span className="cutm">−</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <p className="xs muted">
        Bez nazwisk odchodzących: lata liczymy z eksportu kadr (wiek emerytalny, korekty kadr) w widoku <A href="/pracownicy" className="link">Aktualni pracownicy</A>, decyzja o odejściu należy do pracownika. Mistrz jest dobrowolny, za dodatek. Następców przypisujesz w widoku „Rok po roku” przyciskiem „Dopasuj do stanowisk”. <A href="/program" className="link">Program i koszty</A>
      </p>

      {sel && selPos && (
        <>
          <div className="drawer-bg" onClick={() => setSel(null)} />
          <aside className="drawer" aria-label="Szczegóły miejsca">
            <div className="drawer-h">
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                <span className="eyebrow">{sel.year} · {cohort(sel.year)}</span>
                <h2 className="title" style={{ fontSize: 22 }}>{selPos.name}</h2>
                <span className="sm muted">{selPos.dept} · kierunki: {selPos.fields.join(", ")}</span>
              </div>
              <button className="x" onClick={() => setSel(null)} aria-label="Zamknij">×</button>
            </div>
            <div className="drawer-b">
              <div className="slotsum">
                <div><b>{selSlots.length}</b><span>{selSlots.length === 1 ? "miejsce" : "miejsca"} w {sel.year}</span></div>
                <div className="okc"><b>{selSlots.length - selOpen.length}</b><span>z następcą</span></div>
                <div className="gapc"><b>{selOpen.length}</b><span>wolne</span></div>
              </div>
              {selChanges.map((c) => (
                <div key={c.id} className={`box chgbox ${c.kind === "nowe" ? "plus" : "minus"}`}>
                  <span className="eyebrow">{KIND[c.kind].name} · {c.kind === "nowe" ? `+${c.count}` : `−${c.count}`} {c.kind === "nowe" ? "nowe" : "bez zastępstwa"}{c.project ? ` · ${c.project}` : ""}</span>
                  <b className="sm">{c.title}</b>
                  <span className="xs muted">{c.why}</span>
                </div>
              ))}
              {selSlots.length - selNew.length > 0 && (
              <div className="box soft ovl">
                <span className="eyebrow">Mistrz i wspólna praca</span>
                {selPos.master ? <span className="sm"><b>{selPos.master.name}</b>, {selPos.master.years} lat stażu · {selPos.master.role}{selPos.master.confirmed ? "" : " · do potwierdzenia"}</span>
                  : <span className="sm">Nikt jeszcze nie zgłosił się na mistrza. Zapytaj kierownika działu.</span>}
                <Overlap year={sel.year} people={selSlots.filter((s) => s.person && s.kind !== "nowe").map((s) => s.person!)} free={selOpen.filter((s) => s.kind !== "nowe").length} />
              </div>
              )}
              {selSlots.filter((s) => s.person).map((s) => (
                <div key={s.id} className="stack" style={{ gap: 6 }}>
                  <span className="eyebrow okc">Następca</span>
                  <PersonTile p={s.person!} className="ok" meta={`${s.person!.school} · dyplom ${s.person!.grad} · ${s.person!.home}, ${s.person!.km} km`} />
                </div>
              ))}
              {selOpen.length > 0 && (
                <div className="stack" style={{ gap: 8 }}>
                  <div className="row"><span className="eyebrow gapc">Kandydaci na {selOpen.length === 1 ? (prof === "nowe" ? "nowe miejsce" : "wolne miejsce") : `${selOpen.length} wolne miejsca`}</span><span className="spacer" />
                    {ai.ready && ranked.length > 0 && <button className="btn small ai" disabled={ai.busy} onClick={() => selPos && ai.run(selPos, ranked)}>{ai.busy ? "AI ocenia…" : ranked.some((p) => aiOf(p)) ? "✦ Oceń ponownie" : "✦ Oceń przez AI"}</button>}
                    <span className="xs muted">{ranked.length} w programie</span></div>
                  {ranked.map((p, k) => (
                    <PersonTile key={p.id} p={p} className={k === 0 ? "best" : ""}
                      meta={`${p.school} · dyplom ${p.grad} · ${p.home}, ${p.km} km · ${Math.max(0, sel.year - p.grad) ? `${sel.year - p.grad} ${lata(sel.year - p.grad)} z mistrzem` : "bez zakładki"}`}
                      right={<>
                        <span className={`chip v-${evalOf(p).verdict}`} title={aiOf(p) ? evalOf(p).parts.filter((x) => x.src === "ai").map((x) => `${x.c.name}: ${x.why}`).join("\n") : "Wynik według kryteriów dopasowania"}>{evalOf(p).total} pkt · {k === 0 && evalOf(p).verdict !== "no" ? "najlepszy" : VERDICT[evalOf(p).verdict]}{aiOf(p) ? " · ✦ AI" : ""}</span>
                        <button className={`btn small ${hasMsg(p) ? "ghost" : "soft"}`} onClick={() => message(selOpen[0], p)}>{hasMsg(p) ? "Wiadomość gotowa" : "Przygotuj wiadomość"}</button>
                      </>} />
                  ))}
                  {!ranked.length && <span className="sm">Nikogo pasującego w programie ({cohort(sel.year)}). Zajrzyj do „Wydarzenia i wyjazdy”: tam widać, gdzie szukać.</span>}
                  <span className="xs muted">Ranking według <A href="/kryteria" className="link">kryteriów dopasowania</A>: kompetencje, zaangażowanie, odległość od domu i czas z mistrzem. Następcę przypiszesz w widoku „Rok po roku”.</span>
                </div>
              )}
            </div>
          </aside>
        </>
      )}
    </>
  );
}
