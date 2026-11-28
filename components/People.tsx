"use client";

import { useState } from "react";
import { CITIES, LEVEL, POSITIONS, POS_SHORT, STAGE4, UNIS, YEARS, fits, type Person, type Step } from "@/lib/mock";
import { useStore } from "@/lib/store";
import StepTabs from "./StepTabs";
import { Avatar, Level, StayChip } from "./ui";

type Sort = "osoba" | "etap" | "gotowosc" | "skad" | "pasuje";
const COLS: [Sort | null, string][] = [["osoba", "Osoba"], ["etap", "Etap"], ["gotowosc", "Gotowy do pracy"], ["skad", "Skąd"], ["pasuje", "Pasuje do"]];
const osob = (n: number) => (n === 1 ? "osoba" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "osoby" : "osób");

const slotLabel = (slot?: string) => {
  if (!slot) return null;
  const [pos, year] = slot.split("-");
  return `${POSITIONS.find((p) => p.id === pos)?.name}, ${year}`;
};

/** Kandydaci: jedna lista wszystkich osób w programie, z filtrami, sortowaniem i etapem przy każdej osobie. */
export default function People() {
  const { people, openProfile, openTasks } = useStore();
  const [stage, setStage] = useState<number | null>(null);
  const [uni, setUni] = useState("");
  const [field, setField] = useState("");
  const [ready, setReady] = useState("");
  const [dist, setDist] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ by: Sort; dir: 1 | -1 }>({ by: "gotowosc", dir: 1 });
  const sortBy = (by: Sort) => setSort((cur) => (cur.by === by ? { by, dir: (cur.dir * -1) as 1 | -1 } : { by, dir: by === "etap" || by === "pasuje" ? -1 : 1 }));
  const fitN = (p: Person) => (p.slot ? 99 : POSITIONS.filter((x) => fits(p, x)).length);
  const [adding, setAdding] = useState(false);

  const fields = [...new Set(POSITIONS.flatMap((p) => p.fields))];
  const list = people
    .filter((p) => (stage === null || LEVEL[p.step] === stage) && (!uni || p.school === uni) && (!field || p.field.includes(field))
      && (!ready || p.grad <= +ready) && (!dist || p.km <= +dist) && (!q || `${p.name} ${p.home} ${p.field}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => sort.dir * (sort.by === "gotowosc" ? a.grad - b.grad || LEVEL[a.step] - LEVEL[b.step]
      : sort.by === "etap" ? LEVEL[a.step] - LEVEL[b.step] || b.grad - a.grad
        : sort.by === "skad" ? a.km - b.km
          : sort.by === "pasuje" ? fitN(a) - fitN(b)
            : a.name.split(" ").pop()!.localeCompare(b.name.split(" ").pop()!)));
  const count = (n: number) => people.filter((p) => LEVEL[p.step] === n).length;

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Kandydaci · {people.length} {osob(people.length)}, {people.filter((p) => p.km <= 50).length} z nich do 50 km</span>
          <h1 className="title">Wszyscy w programie</h1>
          <p className="lead">Jedna lista. Kropki pokazują etap: projekt, praktyka, stypendium, etat. Kliknij nagłówek kolumny, żeby posortować.</p>
        </div>
        <button className="btn" onClick={() => setAdding(true)}>+ Dodaj kandydata</button>
      </div>

      <StepTabs all={{ label: "wszyscy", count: people.length }} value={stage === null ? null : String(stage)} onChange={(k) => setStage(k === null ? null : +k)}
        items={[{ key: "0", n: 0, label: "Kontakt", count: count(0) }, ...STAGE4.map((s) => ({ key: String(s.n), n: s.n, label: s.name, count: count(s.n) }))]} />

      <div className="filters">
        <label className="field">Szukaj<input className="finput" value={q} onChange={(e) => setQ(e.target.value)} placeholder="imię, miejscowość, kierunek" /></label>
        <label className="field">Uczelnia<select value={uni} onChange={(e) => setUni(e.target.value)}><option value="">wszystkie</option>{Object.keys(UNIS).map((u) => <option key={u}>{u}</option>)}</select></label>
        <label className="field">Kierunek<select value={field} onChange={(e) => setField(e.target.value)}><option value="">wszystkie</option>{fields.map((f) => <option key={f}>{f}</option>)}</select></label>
        <label className="field">Gotowy do pracy do<select value={ready} onChange={(e) => setReady(e.target.value)}><option value="">dowolnie</option>{YEARS.map((y) => <option key={y}>{y}</option>)}</select></label>
        <label className="field">Dom<select value={dist} onChange={(e) => setDist(e.target.value)}><option value="">dowolnie</option><option value="20">do 20 km</option><option value="50">do 50 km</option></select></label>
      </div>

      <section className="card" style={{ overflowX: "auto" }}>
        <div className="card-h"><span className="sm"><b>{list.length}</b> {osob(list.length)} na liście</span></div>
        <table className="people plist" style={{ minWidth: 860 }}>
          <thead><tr>{COLS.map(([k, l]) => k ? (
            <th key={l} aria-sort={sort.by === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
              <button className={`th-sort${sort.by === k ? " on" : ""}`} onClick={() => sortBy(k)}>{l}<span aria-hidden="true">{sort.by === k ? (sort.dir === 1 ? " ↑" : " ↓") : " ↕"}</span></button>
            </th>) : <th key={l}>{l}</th>)}</tr></thead>
          <tbody>
            {list.map((p) => {
              const fit = POSITIONS.filter((x) => fits(p, x));
              return (
                <tr key={p.id} className="p" onClick={() => openProfile(p.id)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && openProfile(p.id)}>
                  <td><div className="who"><Avatar p={p} /><div><b>{p.name}</b><span>{p.school} · {p.field} · {p.year}</span></div></div></td>
                  <td><Level step={p.step} /></td>
                  <td className="pl-grad"><b className="yr-b">{p.grad}</b></td>
                  <td><StayChip km={p.km} home={p.home} /></td>
                  <td className="sm"><span className="fits">{p.slot ? <span className="chip ok">następca: {slotLabel(p.slot)}</span> : fit.length ? fit.map((x) => <span key={x.id} className="chip pos">{POS_SHORT[x.id]}</span>) : <span className="muted">–</span>}</span>
                    {openTasks.some((t) => t.person === p.id) && <span className="chip info" style={{ marginLeft: 4 }}>sprawa</span>}</td>
                </tr>
              );
            })}
            {!list.length && <tr><td colSpan={5} className="sm muted">Nikt nie pasuje do filtrów.</td></tr>}
          </tbody>
        </table>
      </section>
      {adding && <AddPerson onClose={() => setAdding(false)} />}
    </>
  );
}

function AddPerson({ onClose }: { onClose: () => void }) {
  const { addPerson, say, openProfile } = useStore();
  const [f, setF] = useState({ name: "", school: "PŁ", field: "Automatyka i robotyka", grad: 2030, home: "Wieluń", km: 24, step: "pula" as Step });
  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer" aria-label="Nowy kandydat">
        <div className="drawer-h"><div style={{ flex: 1 }}><span className="eyebrow">Nowy kandydat</span><h2 className="title" style={{ fontSize: 21 }}>Dodaj do programu</h2></div><button className="x" onClick={onClose} aria-label="Zamknij">×</button></div>
        <form className="drawer-b" onSubmit={(e) => {
          e.preventDefault(); if (!f.name.trim()) return;
          const id = `n${Date.now()}`;
          addPerson({ id, name: f.name.trim(), home: f.home, km: f.km, school: f.school, field: f.field, year: "", grad: f.grad, step: f.step, last: "Dodany ręcznie przez kadry", lastWhen: "dziś", history: [["dziś", "Dodany ręcznie przez kadry"]] });
          say(`Dodano: ${f.name.trim()}`); onClose(); openProfile(id);
        }}>
          <label className="field">Imię i nazwisko<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>
          <label className="field">Uczelnia<select value={f.school} onChange={(e) => setF({ ...f, school: e.target.value })}>{Object.keys(UNIS).map((u) => <option key={u}>{u}</option>)}</select></label>
          <label className="field">Kierunek<input value={f.field} onChange={(e) => setF({ ...f, field: e.target.value })} /></label>
          <label className="field">Rok dyplomu<input type="number" value={f.grad} onChange={(e) => setF({ ...f, grad: +e.target.value })} /></label>
          <label className="field">Miejscowość rodzinna<select value={f.home} onChange={(e) => setF({ ...f, home: e.target.value })}>{Object.keys(CITIES).map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="field">Dojazd do zakładu (km)<input type="number" value={f.km} onChange={(e) => setF({ ...f, km: +e.target.value })} /></label>
          <label className="field">Etap<select value={f.step} onChange={(e) => setF({ ...f, step: e.target.value as Step })}><option value="pula">Kontakt</option>{STAGE4.map((s) => <option key={s.n} value={s.step}>{s.n}. {s.name}</option>)}</select></label>
          <button className="btn">Dodaj</button>
        </form>
      </aside>
    </>
  );
}
