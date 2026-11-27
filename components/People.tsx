"use client";

import { useState } from "react";
import { POSITIONS, STEPS, UNIS, YEARS, benchFor, fits, lastCall, onStep, slots, stepOf, type Person } from "@/lib/mock";
import { useStore } from "@/lib/store";
import { Avatar, StayChip, StepChip, initials } from "./ui";

type View = "lista" | "stanowiska" | "uczelnie";

/** 1 osoba, 2–4 osoby (bez 12–14), reszta osób. */
const osob = (n: number) => (n === 1 ? "osoba" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "osoby" : "osób");

const slotLabel = (slot?: string) => {
  if (!slot) return null;
  const [pos, year] = slot.split("-");
  return `${POSITIONS.find((p) => p.id === pos)?.name}, ${year}`;
};

export default function People() {
  const { people, openProfile, openTasks } = useStore();
  const [view, setView] = useState<View>("stanowiska");
  const [field, setField] = useState("");
  const [grad, setGrad] = useState("");
  const [dist, setDist] = useState("");

  const fields = [...new Set(POSITIONS.flatMap((p) => p.fields))];
  const list = people.filter((p) => (!field || p.field.includes(field)) && (!grad || p.grad <= +grad) && (!dist || p.km <= +dist));
  const near = people.filter((p) => p.km <= 50).length;

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Kandydaci · {people.length} {osob(people.length)}, {near} z nich do 50 km</span>
          <h1 className="title">Kto jest w programie i gdzie pasuje</h1>
          <p className="lead">Jedna baza: osoby, uczelnie, konkursy i stypendia. Najpierw ludzie z okolicy, bo zostają dłużej. Klik w osobę otwiera pełny profil.</p>
        </div>
        <div className="seg" role="group" aria-label="Widok">
          <button className={view === "stanowiska" ? "on" : undefined} onClick={() => setView("stanowiska")}>Według stanowisk</button>
          <button className={view === "uczelnie" ? "on" : undefined} onClick={() => setView("uczelnie")}>Według uczelni</button>
          <button className={view === "lista" ? "on" : undefined} onClick={() => setView("lista")}>Lista</button>
        </div>
      </div>

      {view === "stanowiska" && <Lanes people={people} onPick={openProfile} />}
      {view === "uczelnie" && <Unis people={people} onPick={openProfile} />}
      {view === "lista" && (
        <>
          <div className="filters">
            <label className="field">Kierunek<select value={field} onChange={(e) => setField(e.target.value)}><option value="">wszystkie</option>{fields.map((f) => <option key={f}>{f}</option>)}</select></label>
            <label className="field">Dyplom najpóźniej<select value={grad} onChange={(e) => setGrad(e.target.value)}><option value="">dowolnie</option>{YEARS.map((y) => <option key={y}>{y}</option>)}</select></label>
            <label className="field">Dom<select value={dist} onChange={(e) => setDist(e.target.value)}><option value="">dowolnie</option><option value="20">do 20 km</option><option value="50">do 50 km</option></select></label>
          </div>
          <section className="card" style={{ overflowX: "auto" }}>
            <table className="people" style={{ minWidth: 860 }}>
              <thead><tr><th>Osoba</th><th>Skąd</th><th>Krok</th><th>Następca na miejsce</th><th>Fakty</th><th>Ostatnio</th></tr></thead>
              <tbody>
                {[...STEPS].reverse().map((s) => {
                  const ps = list.filter((p) => p.step === s.id).sort((a, b) => a.km - b.km);
                  if (!ps.length) return null;
                  return [
                    <tr key={s.id} className="grp"><td colSpan={6}>{s.name} · {ps.length}</td></tr>,
                    ...ps.map((p) => (
                      <tr key={p.id} className="p" onClick={() => openProfile(p.id)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && openProfile(p.id)}>
                        <td><div className="who"><Avatar p={p} /><div><b>{p.name}</b><span>{p.school} · {p.field} · dyplom {p.grad}</span></div></div></td>
                        <td><StayChip km={p.km} home={p.home} /></td>
                        <td><StepChip step={p.step} /></td>
                        <td className="sm">{slotLabel(p.slot) ?? <span className="muted">–</span>}</td>
                        <td>{p.hire ? <span className="chip ok">„zatrudniłbym”</span> : p.score ? <span className="chip">ocena {p.score}/5</span> : <span className="muted sm">–</span>}
                          {openTasks.some((t) => t.person === p.id) && <span className="chip info" style={{ marginLeft: 4 }}>sprawa</span>}</td>
                        <td className="sm"><span>{p.last}</span><br /><span className="muted xs">{p.lastWhen}</span></td>
                      </tr>
                    )),
                  ];
                })}
              </tbody>
            </table>
          </section>
        </>
      )}
    </>
  );
}

/**
 * Według stanowisk: w kolumnie roku widać miejsca, które się wtedy zwalniają (pomarańczowe: bez następcy, zielone: z następcą)
 * i kandydatów, którzy w tym roku kończą studia. Kandydat zdąży na miejsce, jeśli kończy studia w tym samym roku albo wcześniej.
 */
function Lanes({ people, onPick }: { people: Person[]; onPick: (id: string) => void }) {
  const all = slots(people);
  return (
    <section className="card">
      <div className="howto">
        <b className="sm">Jak czytać</b>
        <span className="sm"><span className="slotpill open">miejsce</span> w tym roku zwalnia się miejsce bez następcy</span>
        <span className="sm"><span className="slotpill ok">miejsce</span> zwalnia się miejsce, następca już jest</span>
        <span className="sm"><span className="dot demo" style={{ background: STEPS[1].color, color: onStep("projekt") }}>KN</span> kandydat kończy w tym roku studia i może zacząć pracę</span>
        <span className="sm">⏰ najpóźniejsze lato na praktykę, żeby mistrz zdążył nauczyć następcę</span>
        <span className="sm muted">Kandydat zdąży na miejsce, jeśli stoi w tej samej kolumnie albo na lewo od niego. Kolor kropki to krok w programie.</span>
      </div>
      <div className="lanes">
        <div className="lane head-row"><span className="xs muted" style={{ padding: "8px 22px" }}>Stanowisko</span>{YEARS.map((y) => <b key={y} className="sm">{y}</b>)}</div>
        {POSITIONS.map((pos) => {
          const ss = all.filter((s) => s.pos.id === pos.id);
          const openSorted = ss.filter((s) => !s.person).sort((a, b) => a.year - b.year);
          const late = openSorted.filter((s) => lastCall(s.year) < YEARS[0]).length;
          const nextOpen = openSorted.find((s) => lastCall(s.year) >= YEARS[0]);
          const bellY = nextOpen ? lastCall(nextOpen.year) : null;
          const ppl = [...people.filter((p) => p.slot?.startsWith(pos.id + "-")), ...benchFor(pos, people)];
          const bench = benchFor(pos, people).length;
          const open = openSorted.length;
          return (
            <div key={pos.id} className="lane">
              <div className="lane-l">
                <b className="sm">{pos.name}</b>
                <span className="xs muted">wolne miejsca: {open} · kandydaci w drodze: {bench}</span>
                {late > 0 && <span className="xs gapc">{late} {late === 1 ? "miejsce" : "miejsca"}: za późno na praktykę, rynek</span>}
              </div>
              {YEARS.map((y) => {
                const here = ppl.filter((p) => Math.max(p.grad, YEARS[0]) === y);
                const sy = ss.filter((s) => s.year === y);
                return (
                  <div key={y} className="lane-c">
                    <div className="marks">
                      {sy.map((s) => <span key={s.id} className={`slotpill ${s.person ? "ok" : "open"}`} title={s.person ? `Następca: ${s.person.name}` : "Wolne miejsce bez następcy"}>miejsce</span>)}
                      {bellY === y && <span title="Ostatnie lato na praktykę">⏰</span>}
                    </div>
                    <div className="dots">
                      {here.map((p) => (
                        <button key={p.id} className={`dot${p.slot ? " assigned" : ""}`} onClick={() => onPick(p.id)} title={`${p.name} · dyplom ${p.grad} · ${stepOf(p.step).short} · ${p.home}, ${p.km} km`}
                          style={{ background: stepOf(p.step).color, color: onStep(p.step), outline: p.km <= 50 ? undefined : "2px dashed var(--line)" }}>
                          {initials(p.name)}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <p className="xs muted" style={{ padding: "0 22px 16px", margin: 0 }}>Zielona obwódka: osoba już przypisana jako następca. Przerywana: dom dalej niż 50 km. Kandydaci z dyplomem przed 2027 są w kolumnie 2027.</p>
    </section>
  );
}

/** Według uczelni: skąd przychodzą następcy, jaki konkurs trwa, ilu jest na każdym kroku. */
function Unis({ people, onPick }: { people: Person[]; onPick: (id: string) => void }) {
  return (
    <div className="unis">
      {Object.entries(UNIS).map(([key, u]) => {
        const ps = people.filter((p) => p.school === key).sort((a, b) => a.km - b.km);
        const feeds = POSITIONS.filter((pos) => ps.some((p) => fits(p, pos)));
        const scholars = ps.filter((p) => p.step === "stypendium");
        return (
          <section key={key} className="card uni">
            <div className="row"><span className="chip dark">{key}</span><span className="chip">{u.city}</span><span className="spacer" /><span className="chip info">{u.status}</span></div>
            <h3 className="h2">{u.name}</h3>
            <div className="box soft">
              <span className="eyebrow">{key === "Liceum" ? "Spotkanie w szkole" : "Konkurs projektowy"} · {u.when}</span>
              <b className="sm">{u.contest}</b>
              <span className="xs muted">{key === "Liceum" ? `Organizacja: ${u.lead}` : `Najlepszych wskazuje: ${u.lead}`}</span>
            </div>
            <div className="funnel">
              {STEPS.slice(0, 4).map((s) => {
                const n = ps.filter((p) => p.step === s.id).length;
                return <div key={s.id}><b style={{ color: n ? undefined : "var(--ink-3)" }}>{n}</b><span className="xs muted">{s.short}</span><i style={{ background: s.color, opacity: n ? 1 : 0.25 }} /></div>;
              })}
            </div>
            <div className="row" style={{ gap: 4 }}>
              {ps.map((p) => <button key={p.id} className="plain" onClick={() => onPick(p.id)} title={`${p.name} · ${p.home}, ${p.km} km`}><Avatar p={p} /></button>)}
              {!ps.length && <span className="sm muted">Nikogo jeszcze z tej uczelni.</span>}
            </div>
            <span className="xs muted">Zasila: {feeds.map((f) => f.name.toLowerCase()).join(", ") || "–"}</span>
            {scholars.length > 0 && <span className="xs">Stypendia: {scholars.map((s) => s.name).join(", ")}</span>}
          </section>
        );
      })}
    </div>
  );
}
