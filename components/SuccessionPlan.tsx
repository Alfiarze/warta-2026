"use client";

import { useMemo, useState } from "react";
import { COST_PER_HIRE, COST_TOTAL, DEPTS, POSITIONS, STEPS, YEARS, candidatesFor, cohort, onStep, slots, type Slot } from "@/lib/mock";
import { A } from "@/lib/router";
import { useStore } from "@/lib/store";
import YearSwap from "./YearSwap";
import { Avatar, Path, StayChip, StepChip, tys } from "./ui";

export default function SuccessionPlan() {
  const { people, addTask, say } = useStore();
  const all = useMemo(() => slots(people), [people]);
  const [dept, setDept] = useState<string>("");
  const [sel, setSel] = useState<{ pos: string; year: number } | null>(null);
  const [offered, setOffered] = useState<Set<string>>(new Set());

  const positions = POSITIONS.filter((p) => !dept || p.dept === dept);
  const visible = all.filter((s) => positions.includes(s.pos));
  const filled = visible.filter((s) => s.person).length;
  const cell = (pos: string, year: number) => visible.filter((s) => s.pos.id === pos && s.year === year);
  const selSlots = sel ? cell(sel.pos, sel.year) : [];
  const selPos = POSITIONS.find((p) => p.id === sel?.pos);

  const offer = (slot: Slot, id: string, name: string) => {
    setOffered((o) => new Set(o).add(id));
    addTask({ person: id, pos: slot.pos.id, slot: slot.id, due: "do 15.12", kind: "Oferta praktyki", why: `Kandydat na ${slot.pos.name.toLowerCase()}, ${slot.year}.`,
      action: "Oferta płatnej praktyki", channel: "E-mail",
      message: `Cześć ${name.split(" ")[0]}! Mamy dla Ciebie płatną praktykę: ${slot.pos.name.toLowerCase()}, lato 2027, 5 200 zł brutto/mies. Uczy ${slot.pos.master?.name ?? "doświadczony inżynier"}. Potwierdzisz do 15 grudnia? Dominika, kadry Warty` });
    say(`Oferta praktyki wysłana: ${name}.`);
  };

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Plan sukcesji 2027–2034</span>
          <h1 className="title">Kto zastąpi odchodzących inżynierów</h1>
          <p className="lead">Każde zwalniane miejsce dostaje następcę z regionu, budowanego od studiów. Uczy go doświadczony inżynier, zanim odejdzie.</p>
        </div>
        <div className="seg" role="group" aria-label="Dział">
          {["", ...DEPTS].map((d) => <button key={d} className={dept === d ? "on" : undefined} onClick={() => setDept(d)}>{d || "Wszystkie"}</button>)}
        </div>
      </div>

      <div className="stats">
        <div className="card stat"><span className="eyebrow">Zwalniane miejsca</span><b>{visible.length}</b><span className="sm muted">stanowiska inżynierskie do 2034</span></div>
        <div className="card stat"><span className="eyebrow">Z następcą</span><b>{filled}</b><span className="sm muted">w programie, z mistrzem</span></div>
        <div className="card stat gap"><span className="eyebrow">Luka</span><b>{visible.length - filled}</b><span className="sm muted">miejsc bez następcy</span></div>
        <div className="card stat dark"><span className="eyebrow">Koszt programu</span><b>{tys(COST_TOTAL)}</b><span className="sm muted">rocznie · ok. {tys(COST_PER_HIRE)} na zatrudnionego inżyniera</span></div>
      </div>

      <YearSwap slots={visible} onSlot={(pos, year) => setSel({ pos, year })} />

      <section className="card">
        <div className="card-h">
          <h2 className="h2">Zwalniane miejsca według stanowiska i roku</h2>
          <div className="legend">
            {STEPS.slice(1).map((s) => <span key={s.id}><i style={{ background: s.color }} />{s.short}</span>)}
            <span><i className="h" />luka</span>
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
                  <td className="pos">
                    <b>{p.name}</b>
                    <span>{p.dept} · mistrz: {p.master ? `${p.master.name}, ${p.master.years} lat` : "brak"}</span>
                  </td>
                  {YEARS.map((y) => {
                    const c = cell(p.id, y);
                    const on = sel?.pos === p.id && sel.year === y;
                    if (!c.length) return <td key={y}><div className="cell empty" aria-hidden="true" /></td>;
                    return (
                      <td key={y}>
                        <button className={`cell has${on ? " sel" : ""}`} onClick={() => setSel({ pos: p.id, year: y })}
                          aria-label={`${p.name}, ${y}: ${c.map((s) => s.person?.name ?? "luka").join(", ")}`}>
                          {c.map((s) =>
                            s.person ? (
                              <span key={s.id} className="succ" style={{ background: STEPS.find((x) => x.id === s.person!.step)!.color, color: onStep(s.person.step) }} title={s.person.name}>
                                {s.person.name.split(" ").map((w) => w[0]).join("")}
                              </span>
                            ) : (
                              <span key={s.id} className="hole" title="Luka">+</span>
                            ),
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Luka w roku</td>
                {YEARS.map((y) => {
                  const ys = visible.filter((s) => s.year === y);
                  const gap = ys.filter((s) => !s.person).length;
                  return <td key={y}>{ys.length ? <><b>{gap}</b> z {ys.length}</> : "–"}</td>;
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <p className="xs muted">
        Bez nazwisk odchodzących: daty orientacyjne z kadr (wiek emerytalny), pracownik decyduje sam. Rola mistrza jest dobrowolna, za dodatek, wg regulaminu uzgodnionego ze związkami.
        Plan aktualizujemy raz na kwartał dla Zarządu. <A href="/program" className="link">Założenia i koszty</A>
      </p>

      {sel && selPos && (
        <>
          <div className="drawer-bg" onClick={() => setSel(null)} />
          <aside className="drawer" aria-label="Szczegóły miejsca">
            <div className="drawer-h">
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                <span className="eyebrow">Zwalniane miejsce · {sel.year} · {cohort(sel.year)}</span>
                <h2 className="title" style={{ fontSize: 22 }}>{selPos.name}</h2>
                <span className="sm muted">{selPos.dept} · kierunki: {selPos.fields.join(", ")}</span>
              </div>
              <button className="x" onClick={() => setSel(null)} aria-label="Zamknij">×</button>
            </div>
            <div className="drawer-b">
              <div className="box soft">
                <span className="eyebrow">Mistrz</span>
                {selPos.master ? (
                  <div className="master">
                    <span className="avatar">{selPos.master.name[0]}</span>
                    <div style={{ flex: 1 }}>
                      <b>{selPos.master.name}, {selPos.master.years} lat stażu</b>
                      <div className="sm muted">{selPos.master.role}</div>
                    </div>
                    <span className={`chip ${selPos.master.confirmed ? "ok" : "gap"}`}>{selPos.master.confirmed ? "potwierdził" : "do potwierdzenia"}</span>
                  </div>
                ) : (
                  <span className="sm">Nikt jeszcze nie zgłosił się na mistrza. Zapytaj kierownika działu.</span>
                )}
              </div>

              {selSlots.map((s: Slot, i) =>
                s.person ? (
                  <div key={s.id} className="box">
                    <span className="eyebrow">Następca{selSlots.length > 1 ? ` · miejsce ${i + 1}` : ""}</span>
                    <div className="master">
                      <Avatar p={s.person} lg />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <b>{s.person.name}</b>
                        <div className="sm muted">{s.person.school} · {s.person.field} · dyplom {s.person.grad}</div>
                      </div>
                    </div>
                    <div className="row"><StepChip step={s.person.step} /><StayChip km={s.person.km} home={s.person.home} /></div>
                    <Path step={s.person.step} />
                    <span className="sm muted">Ostatnio: {s.person.last}, {s.person.lastWhen}.</span>
                  </div>
                ) : (
                  <div key={s.id} className="box gap">
                    <span className="eyebrow" style={{ color: "var(--gap)" }}>Luka{selSlots.length > 1 ? ` · miejsce ${i + 1}` : ""}</span>
                    <span className="sm">Brak następcy. Kandydaci z regionu pasujący kierunkiem i rokiem dyplomu:</span>
                    {(() => {
                      const cands = candidatesFor(s, new Set(), people);
                      if (!cands.length)
                        return <span className="sm">Nikogo z rocznika {sel.year} w programie ({cohort(sel.year)}). Źródło: lekcja w sterowni dla klas mat-fiz i Święta w domu.</span>;
                      return cands.map((p) => (
                        <div key={p.id} className="cand">
                          <Avatar p={p} />
                          <div className="cand-n">
                            <b>{p.name}</b>
                            <span className="xs muted">{p.school} · {p.field} · dyplom {p.grad} · {p.home}, {p.km} km</span>
                          </div>
                          {offered.has(p.id) ? <span className="chip ok">wysłano</span> : <button className="btn small" onClick={() => offer(s, p.id, p.name)}>Oferta praktyki</button>}
                        </div>
                      ));
                    })()}
                  </div>
                ),
              )}

              <div className="box soft">
                <span className="eyebrow">Koszt domknięcia</span>
                <span className="sm">Ok. <b>{tys(COST_PER_HIRE)}</b> na zatrudnionego inżyniera (cały lejek: konkurs, praktyka, stypendium, mistrz). Nieudane wdrożenie z rynku kosztuje ok. 150 tys. zł.</span>
              </div>
            </div>
          </aside>
        </>
      )}
    </>
  );
}
