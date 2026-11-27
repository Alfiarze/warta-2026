"use client";

import { useMemo, useState } from "react";
import { COST_PER_HIRE, COST_TOTAL, DEPTS, POSITIONS, STEPS, YEARS, cohort, onStep, rankFor, slots, type Person, type Slot } from "@/lib/mock";
import { A } from "@/lib/router";
import { useStore } from "@/lib/store";
import { Avatar, Level, StayChip, tys } from "./ui";
import YearView from "./YearView";

export default function SuccessionPlan() {
  const { people, updatePerson, addTask, say, openProfile } = useStore();
  const all = useMemo(() => slots(people), [people]);
  const [dept, setDept] = useState("");
  const [sel, setSel] = useState<{ pos: string; year: number } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [view, setView] = useState<"rok" | "tabela">("rok");
  const [offered, setOffered] = useState<Set<string>>(new Set());

  const positions = POSITIONS.filter((p) => !dept || p.dept === dept);
  const visible = all.filter((s) => positions.includes(s.pos));
  const filled = visible.filter((s) => s.person).length;
  const cell = (pos: string, year: number) => visible.filter((s) => s.pos.id === pos && s.year === year);
  const selPos = POSITIONS.find((p) => p.id === sel?.pos);
  const selSlots = sel ? cell(sel.pos, sel.year) : [];

  const assign = (slot: Slot, p: Person) => {
    updatePerson(p.id, { slot: slot.id, history: [["dziś", `Przypisany jako następca: ${slot.pos.name}, ${slot.year}`], ...p.history] });
    say(`${p.name}: następca na ${slot.pos.name.toLowerCase()}, ${slot.year}`);
  };
  const offer = (slot: Slot, p: Person) => {
    setOffered(new Set(offered).add(p.id));
    addTask({ person: p.id, pos: slot.pos.id, slot: slot.id, due: "do 15.12", kind: "Oferta praktyki", why: `Kandydat na ${slot.pos.name.toLowerCase()}, ${slot.year}.`,
      action: "Oferta płatnej praktyki", channel: "E-mail",
      message: `Cześć ${p.name.split(" ")[0]}! Mamy dla Ciebie płatną praktykę: ${slot.pos.name.toLowerCase()}, lato 2027, 5 200 zł brutto/mies. Uczy ${slot.pos.master?.name ?? "doświadczony inżynier"}. Potwierdzisz do 15 grudnia? Dominika, kadry Warty` });
    say(`Oferta praktyki wysłana: ${p.name}`);
  };

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Plan sukcesji 2027–2034</span>
          <h1 className="title">Kto zastąpi odchodzących inżynierów</h1>
          <p className="lead">Rok po roku: kto odchodzi i kto może go zastąpić. Tabela: braki na każdym stanowisku w całym okresie.</p>
        </div>
        <div className="row">
        <div className="seg" role="group" aria-label="Widok">
          <button className={view === "rok" ? "on" : undefined} onClick={() => setView("rok")}>Rok po roku</button>
          <button className={view === "tabela" ? "on" : undefined} onClick={() => setView("tabela")}>Tabela stanowisk</button>
        </div>
        <div className="seg" role="group" aria-label="Dział">
          {["", ...DEPTS].map((d) => <button key={d} className={dept === d ? "on" : undefined} onClick={() => setDept(d)}>{d || "Wszystkie"}</button>)}
        </div>
        </div>
      </div>

      <div className="stats">
        <div className="card stat"><span className="eyebrow">Zwalniane miejsca</span><b>{visible.length}</b><span className="sm muted">stanowiska inżynierskie do 2034</span></div>
        <div className="card stat ok"><span className="eyebrow">Obsadzone</span><b>{filled}</b><span className="sm muted">mają następcę z programu</span></div>
        <div className="card stat gap"><span className="eyebrow">Wolne</span><b>{visible.length - filled}</b><span className="sm muted">miejsc bez następcy</span></div>
        <div className="card stat dark"><span className="eyebrow">Koszt programu</span><b>{tys(COST_TOTAL)}</b><span className="sm muted">rocznie · ok. {tys(COST_PER_HIRE)} na zatrudnionego inżyniera</span></div>
      </div>

      {view === "rok" ? <YearView slots={visible} onSlot={(pos, year) => setSel({ pos, year })} /> : (
      <section className="card">
        <div className="card-h">
          <h2 className="h2">Braki według stanowiska i roku · kliknij, żeby zobaczyć kandydatów</h2>
          <div className="legend">
            {STEPS.slice(1).map((st) => <span key={st.id}><i style={{ background: st.color }} />{st.short}</span>)}
            <span><i className="h" />wolne miejsca</span>
          </div>
        </div>
        <div className="plan">
          <table>
            <thead>
              <tr>
                <th>Stanowisko</th>
                {YEARS.map((y) => <th key={y}><b>{y}</b>{cohort(y)}</th>)}
              </tr>
            </thead>
            <tbody>
              {positions.map((p) => (
                <tr key={p.id}>
                  <td className="pos"><b>{p.name}</b><span>{p.dept} · mistrz: {p.master ? `${p.master.name}, ${p.master.years} lat` : "brak"}</span></td>
                  {YEARS.map((y) => {
                    const c = cell(p.id, y);
                    if (!c.length) return <td key={y}><div className="cell empty" aria-hidden="true" /></td>;
                    const ok = c.filter((s) => s.person).length;
                    const free = c.length - ok;
                    const on = sel?.pos === p.id && sel.year === y;
                    return (
                      <td key={y}>
                        <button className={`cell has${on ? " sel" : ""}`} onClick={() => setSel({ pos: p.id, year: y })} aria-label={`${p.name}, ${y}: obsadzone ${ok}, wolne ${free}`}>
                          {c.filter((s) => s.person).map((s) => (
                            <span key={s.id} className="succ" style={{ background: STEPS.find((x) => x.id === s.person!.step)!.color, color: onStep(s.person!.step) }} title={s.person!.name}>
                              {s.person!.name.split(" ").map((w) => w[0]).join("")}
                            </span>
                          ))}
                          {free > 0 && <span className="hole" title={`${free} ${free === 1 ? "wolne miejsce" : "wolne miejsca"}`}>+</span>}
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
      </section>
      )}

      <p className="xs muted">
        Bez nazwisk odchodzących: lata orientacyjne z kadr, decyzja o odejściu należy do pracownika. Mistrz jest dobrowolny, za dodatek. <A href="/program" className="link">Program i koszty</A>
      </p>

      {sel && selPos && (
        <>
          <div className="drawer-bg" onClick={() => setSel(null)} />
          <aside className="drawer" aria-label="Szczegóły miejsca">
            <div className="drawer-h">
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                <span className="eyebrow">{sel.year} · {cohort(sel.year)} · {selSlots.length} {selSlots.length === 1 ? "miejsce" : "miejsca"}</span>
                <h2 className="title" style={{ fontSize: 22 }}>{selPos.name}</h2>
                <span className="sm muted">{selPos.dept} · kierunki: {selPos.fields.join(", ")}</span>
              </div>
              <button className="x" onClick={() => setSel(null)} aria-label="Zamknij">×</button>
            </div>
            <div className="drawer-b">
              <div className="box soft">
                <span className="eyebrow">Mistrz</span>
                {selPos.master ? <span className="sm"><b>{selPos.master.name}</b>, {selPos.master.years} lat stażu · {selPos.master.role}{selPos.master.confirmed ? "" : " · do potwierdzenia"}</span>
                  : <span className="sm">Nikt jeszcze nie zgłosił się na mistrza. Zapytaj kierownika działu.</span>}
              </div>
              {selSlots.map((s, i) => {
                if (s.person) {
                  return (
                    <div key={s.id} className="box okbox">
                      <span className="eyebrow">Miejsce {i + 1}: obsadzone</span>
                      <button className="cand plain" onClick={() => openProfile(s.person!.id)}>
                        <Avatar p={s.person} />
                        <span className="cand-n"><b>{s.person.name}</b><span className="xs muted">{s.person.school} · {s.person.field} · dyplom {s.person.grad}</span></span>
                        <Level step={s.person.step} />
                      </button>
                    </div>
                  );
                }
                const ranked = rankFor(s, people);
                const isOpen = open === s.id || (open === null && i === selSlots.findIndex((x) => !x.person));
                return (
                  <div key={s.id} className="box gapbox">
                    <button className="row plain" style={{ width: "100%" }} onClick={() => setOpen(isOpen ? "" : s.id)} aria-expanded={isOpen}>
                      <span className="eyebrow" style={{ color: "var(--gap)" }}>Miejsce {i + 1}: wolne</span><span className="spacer" />
                      <span className="sm">{ranked.length} {ranked.length === 1 ? "kandydat" : "kandydatów"} {isOpen ? "▾" : "▸"}</span>
                    </button>
                    {isOpen && ranked.map((p, k) => (
                      <div key={p.id} className={`cand rank${k === 0 ? " best" : ""}`}>
                        <span className="rank-n">{k + 1}</span>
                        <button className="plain" onClick={() => openProfile(p.id)}><Avatar p={p} /></button>
                        <div className="cand-n">
                          <b>{p.name}{k === 0 && <span className="chip ok" style={{ marginLeft: 6 }}>najlepsze dopasowanie</span>}</b>
                          <span className="xs muted">{p.school} · dyplom {p.grad} · {p.home}, {p.km} km{p.hire ? " · „zatrudniłbym”" : ""}</span>
                          <span className="row" style={{ gap: 6, marginTop: 2 }}><Level step={p.step} /><StayChip km={p.km} /></span>
                        </div>
                        <div className="stack" style={{ gap: 4 }}>
                          <button className="btn small" onClick={() => assign(s, p)}>Przypisz</button>
                          {offered.has(p.id) ? <span className="chip ok">oferta wysłana</span> : <button className="btn small ghost" onClick={() => offer(s, p)}>Oferta praktyki</button>}
                        </div>
                      </div>
                    ))}
                    {isOpen && !ranked.length && <span className="sm">Nikogo pasującego w programie ({cohort(sel.year)}). Zobacz zakładkę Wydarzenia i wyjazdy.</span>}
                  </div>
                );
              })}
            </div>
          </aside>
        </>
      )}
    </>
  );
}
