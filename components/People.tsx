"use client";

import { useState } from "react";
import { PEOPLE, POSITIONS, STEPS, type Person } from "@/lib/mock";
import { Avatar, Path, StayChip, StepChip } from "./ui";

const slotLabel = (slot?: string) => {
  if (!slot) return null;
  const [pos, year] = slot.split("-");
  return `${POSITIONS.find((p) => p.id === pos)?.name}, ${year}`;
};

export default function People() {
  const [sel, setSel] = useState<Person | null>(null);
  const [near, setNear] = useState(false);
  const list = PEOPLE.filter((p) => !near || p.km <= 50);
  const groups = [...STEPS].reverse().map((s) => ({ s, people: list.filter((p) => p.step === s.id).sort((a, b) => a.km - b.km) })).filter((g) => g.people.length);

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Następcy i kandydaci · {PEOPLE.length} osób</span>
          <h1 className="title">Kto jest w programie</h1>
          <p className="lead">Jedna lista zamiast arkuszy. Osoby z okolicy na górze, bo zostają dłużej.</p>
        </div>
        <div className="seg" role="group" aria-label="Filtr">
          <button className={!near ? "on" : undefined} onClick={() => setNear(false)}>Wszyscy</button>
          <button className={near ? "on" : undefined} onClick={() => setNear(true)}>Do 50 km</button>
        </div>
      </div>

      <section className="card" style={{ overflowX: "auto" }}>
        <table className="people" style={{ minWidth: 820 }}>
          <thead><tr><th>Osoba</th><th>Skąd</th><th>Krok</th><th>Następca na miejsce</th><th>Ostatnio</th></tr></thead>
          <tbody>
            {groups.map(({ s, people }) => (
              <FragmentRows key={s.id} title={`${s.name} · ${people.length}`} people={people} onPick={setSel} />
            ))}
          </tbody>
        </table>
      </section>

      {sel && (
        <>
          <div className="drawer-bg" onClick={() => setSel(null)} />
          <aside className="drawer" aria-label="Profil">
            <div className="drawer-h">
              <Avatar p={sel} lg />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                <h2 className="title" style={{ fontSize: 21 }}>{sel.name}</h2>
                <span className="sm muted">{sel.school} · {sel.field} · {sel.year} · dyplom {sel.grad}</span>
              </div>
              <button className="x" onClick={() => setSel(null)} aria-label="Zamknij">×</button>
            </div>
            <div className="drawer-b">
              <div className="row"><StepChip step={sel.step} /><StayChip km={sel.km} home={sel.home} />{sel.hire && <span className="chip ok">opiekun: „zatrudniłbym”</span>}</div>
              <Path step={sel.step} />
              <div className="box soft">
                <span className="eyebrow">Następca na miejsce</span>
                <b className="sm">{slotLabel(sel.slot) ?? "Jeszcze nie przypisany. Plan sukcesji podpowie pasujące miejsce."}</b>
              </div>
              <div className="stack" style={{ gap: 6 }}>
                <span className="eyebrow">Historia</span>
                <div className="hist">{sel.history.map(([d, t]) => <div key={d + t}><span className="muted">{d}</span><span>{t}</span></div>)}</div>
              </div>
            </div>
          </aside>
        </>
      )}
    </>
  );
}

function FragmentRows({ title, people, onPick }: { title: string; people: Person[]; onPick: (p: Person) => void }) {
  return (
    <>
      <tr className="grp"><td colSpan={5}>{title}</td></tr>
      {people.map((p) => (
        <tr key={p.id} className="p" onClick={() => onPick(p)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onPick(p)}>
          <td><div className="who"><Avatar p={p} /><div><b>{p.name}</b><span>{p.school} · {p.field} · {p.year}</span></div></div></td>
          <td><StayChip km={p.km} home={p.home} /></td>
          <td><StepChip step={p.step} /></td>
          <td className="sm">{slotLabel(p.slot) ?? <span className="muted">–</span>}</td>
          <td className="sm"><span>{p.last}</span><br /><span className="muted xs">{p.lastWhen}</span></td>
        </tr>
      ))}
    </>
  );
}
