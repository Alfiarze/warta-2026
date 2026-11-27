"use client";

import { useState } from "react";
import { CITIES, LEVEL, POSITIONS, STAGE4, UNIS, YEARS, fits, type Person, type Step } from "@/lib/mock";
import { useStore } from "@/lib/store";
import { Avatar, Level, ReadyAxis, StayChip } from "./ui";

type Sort = "gotowosc" | "etap" | "odleglosc" | "nazwisko";
const SORTS: [Sort, string][] = [["gotowosc", "Gotowy do pracy"], ["etap", "Etap"], ["odleglosc", "Odległość od zakładu"], ["nazwisko", "Nazwisko"]];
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
  const [sort, setSort] = useState<Sort>("gotowosc");
  const [adding, setAdding] = useState(false);

  const fields = [...new Set(POSITIONS.flatMap((p) => p.fields))];
  const list = people
    .filter((p) => (stage === null || LEVEL[p.step] === stage) && (!uni || p.school === uni) && (!field || p.field.includes(field))
      && (!ready || p.grad <= +ready) && (!dist || p.km <= +dist) && (!q || `${p.name} ${p.home} ${p.field}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => sort === "gotowosc" ? a.grad - b.grad || LEVEL[b.step] - LEVEL[a.step]
      : sort === "etap" ? LEVEL[b.step] - LEVEL[a.step] || a.grad - b.grad
        : sort === "odleglosc" ? a.km - b.km : a.name.split(" ").pop()!.localeCompare(b.name.split(" ").pop()!));
  const count = (n: number) => people.filter((p) => LEVEL[p.step] === n).length;

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Kandydaci · {people.length} {osob(people.length)}, {people.filter((p) => p.km <= 50).length} z nich do 50 km</span>
          <h1 className="title">Wszyscy w programie</h1>
          <p className="lead">Jedna lista. Kropki pokazują etap (projekt, praktyka, stypendium, etat), oś pokazuje, kiedy osoba będzie gotowa do pracy.</p>
        </div>
        <button className="btn" onClick={() => setAdding(true)}>+ Dodaj kandydata</button>
      </div>

      <div className="stagebar" role="group" aria-label="Etap">
        <button className={stage === null ? "on" : undefined} onClick={() => setStage(null)}><b>{people.length}</b><span>Wszyscy</span></button>
        <button className={stage === 0 ? "on" : undefined} onClick={() => setStage(0)}><b>{count(0)}</b><span>Kontakt</span></button>
        {STAGE4.map((s) => (
          <button key={s.n} className={stage === s.n ? "on" : undefined} onClick={() => setStage(s.n)}>
            <b>{count(s.n)}</b><span>{s.n}. {s.name}</span>
          </button>
        ))}
      </div>

      <div className="filters">
        <label className="field">Szukaj<input className="finput" value={q} onChange={(e) => setQ(e.target.value)} placeholder="imię, miejscowość, kierunek" /></label>
        <label className="field">Uczelnia<select value={uni} onChange={(e) => setUni(e.target.value)}><option value="">wszystkie</option>{Object.keys(UNIS).map((u) => <option key={u}>{u}</option>)}</select></label>
        <label className="field">Kierunek<select value={field} onChange={(e) => setField(e.target.value)}><option value="">wszystkie</option>{fields.map((f) => <option key={f}>{f}</option>)}</select></label>
        <label className="field">Gotowy do pracy do<select value={ready} onChange={(e) => setReady(e.target.value)}><option value="">dowolnie</option>{YEARS.map((y) => <option key={y}>{y}</option>)}</select></label>
        <label className="field">Dom<select value={dist} onChange={(e) => setDist(e.target.value)}><option value="">dowolnie</option><option value="20">do 20 km</option><option value="50">do 50 km</option></select></label>
        <label className="field">Sortuj<select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>{SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      </div>

      <section className="card" style={{ overflowX: "auto" }}>
        <div className="card-h"><span className="sm"><b>{list.length}</b> {osob(list.length)} na liście</span></div>
        <table className="people" style={{ minWidth: 1180 }}>
          <thead><tr><th>Osoba</th><th>Etap</th><th>Gotowy do pracy</th><th>Skąd</th><th>Pasuje do</th><th>Ostatnio</th></tr></thead>
          <tbody>
            {list.map((p) => {
              const fit = POSITIONS.filter((x) => fits(p, x));
              return (
                <tr key={p.id} className="p" onClick={() => openProfile(p.id)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && openProfile(p.id)}>
                  <td><div className="who"><Avatar p={p} /><div><b>{p.name}</b><span>{p.school} · {p.field} · {p.year}</span></div></div></td>
                  <td><Level step={p.step} /></td>
                  <td><ReadyAxis year={p.grad} /></td>
                  <td><StayChip km={p.km} home={p.home} /></td>
                  <td className="sm">{p.slot ? <span className="chip ok">następca: {slotLabel(p.slot)}</span> : fit.length ? `${fit.length} ${fit.length === 1 ? "stanowisko" : "stanowiska"}` : <span className="muted">–</span>}
                    {openTasks.some((t) => t.person === p.id) && <span className="chip info" style={{ marginLeft: 4 }}>sprawa</span>}</td>
                  <td className="sm last" title={p.last}><span>{p.last}</span><span className="muted xs">{p.lastWhen}</span></td>
                </tr>
              );
            })}
            {!list.length && <tr><td colSpan={6} className="sm muted">Nikt nie pasuje do filtrów.</td></tr>}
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
