"use client";

import { useEffect, useMemo, useState } from "react";
import { ETAT, KIND, balance, freeOut, zl, type Change, type ChangeKind } from "@/lib/changes";
import { YEARS, fits } from "@/lib/mock";
import { useStore } from "@/lib/store";

const KCOLOR: Record<ChangeKind, string> = { auto: "#1d4f8f", przejecie: "#5b8fd4", redukcja: "#87909a", nowe: "#3f7a12" };
const S = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
const KICON: Record<ChangeKind, React.FC> = {
  auto: () => <svg {...S}><rect x="5" y="8" width="14" height="11" rx="3" /><path d="M12 8V5M9 13h.01M15 13h.01M9.5 16h5M3 12v3M21 12v3" /></svg>,
  przejecie: () => <svg {...S}><path d="M4 8h14l-3-3M20 16H6l3 3" /></svg>,
  redukcja: () => <svg {...S}><circle cx="10" cy="8" r="3.5" /><path d="M3.5 20c.7-3.6 3.3-5.6 6.5-5.6 1.6 0 3 .5 4.1 1.4M16 18h5" /></svg>,
  nowe: () => <svg {...S}><circle cx="10" cy="8" r="3.5" /><path d="M3.5 20c.7-3.6 3.3-5.6 6.5-5.6 1.6 0 3 .5 4.1 1.4M18.5 15v6M15.5 18h6" /></svg>,
};

const miejsc = (n: number) => `${n} ${n === 1 ? "miejsce" : n < 5 ? "miejsca" : "miejsc"}`;
const mln = (n: number) => (n >= 1000000 ? `${(n / 1000000).toLocaleString("pl-PL", { maximumFractionDigits: 1 })} mln zł` : zl(n));

let readyCache: boolean | null = null;

/** Zmiany w zespole: propozycje asystenta i AI, plan przyjętych zmian, ręczne dodawanie. Przyjęte zmiany przeliczają cały plan. */
export default function TeamPlan({ onSlot }: { onSlot: (pos: string, year: number) => void }) {
  const { changes, setChangeStatus, addChanges, positions, basePositions, forecast, people, say } = useStore();
  const taken = new Set(people.flatMap((p) => (p.slot ? [p.slot] : [])));
  const [form, setForm] = useState(false);
  const [ready, setReady] = useState<boolean | null>(readyCache);
  const [busy, setBusy] = useState(false);
  const b = balance(positions);
  const headcount = forecast.filter((f) => f.pos).length;
  const posName = (id: string) => positions.find((p) => p.id === id)?.name ?? changes.find((c) => c.newPos?.id === id)?.newPos?.name ?? id;
  const proposed = changes.filter((c) => c.status === "proposed");
  const accepted = changes.filter((c) => c.status === "accepted").sort((a, b) => a.year - b.year);
  const rejected = changes.filter((c) => c.status === "rejected");

  useEffect(() => {
    if (readyCache !== null) return;
    fetch("/api/plan", { cache: "no-store" }).then((r) => (r.ok ? r.json() : { ready: false }))
      .then((j: { ready?: boolean }) => { readyCache = Boolean(j.ready); setReady(readyCache); })
      .catch(() => { readyCache = false; setReady(false); });
  }, []);

  const askAi = async () => {
    setBusy(true);
    try {
      const r = await fetch("/api/plan", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headcount,
          positions: positions.map((p) => ({ id: p.id, name: p.name, dept: p.dept, fields: p.fields, mentor: p.master?.name ?? null, out: p.out, cut: p.cut ?? {}, add: p.add ?? {}, candidates: people.filter((x) => !x.slot && fits(x, p)).length })),
          changes: changes.filter((c) => c.status !== "rejected").map((c) => ({ title: c.title, kind: c.kind, pos: c.pos, year: c.year, status: c.status })),
        }),
      });
      const j = (await r.json()) as { changes?: Change[]; error?: string };
      if (!r.ok || !j.changes) { say(j.error ?? "AI niedostępne"); return; }
      addChanges(j.changes);
      say(`AI zaproponowało ${j.changes.length} ${j.changes.length === 1 ? "zmianę" : "zmiany"}`);
    } catch { say("AI niedostępne"); } finally { setBusy(false); }
  };

  const perYear = YEARS.map((y) => ({
    y,
    repl: positions.reduce((a, p) => a + (p.out[y] ?? 0), 0),
    add: positions.reduce((a, p) => a + (p.add?.[y] ?? 0), 0),
    cut: positions.reduce((a, p) => a + (p.cut?.[y] ?? 0), 0),
  }));
  const max = Math.max(...perYear.map((x) => x.repl + x.add + x.cut), 1);

  const Effect = ({ c }: { c: Change }) => <span className={`chip ${c.kind === "nowe" ? "ok" : ""}`}>{c.kind === "nowe" ? `+${miejsc(c.count)} od ${c.year}` : `−${miejsc(c.count)} w ${c.year}`}</span>;

  return (
    <div className="stack" style={{ gap: 14 }}>
      <section className="card tp-top">
        <div className="tp-kpis">
          <div><span className="eyebrow">Zastępstwa</span><b>{b.repl}</b><span className="xs muted">miejsc po odejściach do obsadzenia</span></div>
          <div><span className="eyebrow">Bez zastępstwa</span><b className="mutedb">−{b.cut}</b><span className="xs muted">automatyzacja, przejęcie, mniejszy zespół{b.cut ? ` · ${zl(b.cut * ETAT)} mniej rocznie` : ""}</span></div>
          <div><span className="eyebrow">Nowe miejsca</span><b className="okc">+{b.add}</b><span className="xs muted">rozwój zakładu{b.add ? ` · ${zl(b.add * ETAT)} więcej rocznie` : ""}</span></div>
          <div><span className="eyebrow">Zespół inżynierski w 2034</span><b>{headcount} → {headcount - b.cut + b.add}</b><span className="xs muted">dziś według eksportu kadr</span></div>
        </div>
        <div className="tp-years" aria-label="Miejsca do obsadzenia w kolejnych latach">
          {perYear.map(({ y, repl, add, cut }) => (
            <div key={y} className="tp-y">
              <span className="xs"><b>{repl + add}</b>{cut ? <span className="muted"> (−{cut})</span> : null}</span>
              <span className="tp-col" style={{ height: 110 }}>
                {cut > 0 && <i className="cut" style={{ height: `${(cut / max) * 100}%` }} title={`${cut} bez zastępstwa`} />}
                {add > 0 && <i className="add" style={{ height: `${(add / max) * 100}%` }} title={`${add} nowe`} />}
                {repl > 0 && <i className="repl" style={{ height: `${(repl / max) * 100}%` }} title={`${repl} zastępstw`} />}
              </span>
              <span className="xs muted">{y}</span>
            </div>
          ))}
          <div className="tp-leg xs">
            <span><i className="repl" />zastępstwa</span><span><i className="add" />nowe miejsca</span><span><i className="cut" />bez zastępstwa</span>
          </div>
        </div>
      </section>

      <div className="tp-cols">
        <section className="card">
          <div className="card-h">
            <div className="stack" style={{ gap: 2 }}><h2 className="h2">Propozycje asystenta</h2><span className="xs muted">z danych planu: lata odejść, brak mistrza, mało kandydatów, projekty rozwojowe</span></div>
            <button className="btn small ai" disabled={!ready || busy} onClick={askAi} title={ready === false ? "Propozycje AI działają na serwerze z kluczem ANTHROPIC_API_KEY" : undefined}>{busy ? "AI analizuje plan…" : "✦ Poproś AI o propozycje"}</button>
          </div>
          <div className="pad stack" style={{ gap: 10 }}>
            {proposed.map((c) => {
              const I = KICON[c.kind];
              return (
                <article key={c.id} className="chg" style={{ ["--k" as string]: KCOLOR[c.kind] }}>
                  <div className="row" style={{ gap: 8 }}>
                    <span className="chg-ic"><I /></span>
                    <span className="eyebrow" style={{ color: KCOLOR[c.kind] }}>{KIND[c.kind].name}</span>
                    {c.project && <span className="chip">{c.project}</span>}
                    <span className="spacer" />
                    <span className={`chip${c.by === "ai" ? " ai" : ""}`}>{c.by === "ai" ? "✦ AI" : c.by === "kadry" ? "kadry" : "asystent"}</span>
                  </div>
                  <b>{c.title}</b>
                  <span className="sm">{posName(c.pos)}{c.to ? ` → obowiązki przejmuje: ${posName(c.to).toLowerCase()}` : ""} · <Effect c={c} /></span>
                  <span className="sm muted">{c.why}</span>
                  <div className="row">
                    {c.capex ? <span className="xs muted">koszt jednorazowy ok. {mln(c.capex)}</span> : null}
                    <span className="xs muted">{c.kind === "nowe" ? `etaty: +${zl(c.count * ETAT)}/rok` : `etaty: −${zl(c.count * ETAT)}/rok`}</span>
                    <span className="spacer" />
                    <button className="btn small ghost" onClick={() => setChangeStatus(c.id, "rejected")}>Odrzuć</button>
                    <button className="btn small" onClick={() => { setChangeStatus(c.id, "accepted"); say(`W planie: ${c.title}`); }}>Przyjmij do planu</button>
                  </div>
                </article>
              );
            })}
            {!proposed.length && <span className="sm muted">Brak nowych propozycji. {ready ? "Poproś AI o kolejne albo dodaj zmianę ręcznie." : "Dodaj zmianę ręcznie."}</span>}
            {ready === false && <span className="xs muted">Propozycje bez AI liczy asystent z danych planu. Na serwerze z kluczem ANTHROPIC_API_KEY kolejne proponuje Claude.</span>}
          </div>
        </section>

        <section className="card">
          <div className="card-h">
            <div className="stack" style={{ gap: 2 }}><h2 className="h2">Plan zmian</h2><span className="xs muted">przyjęte zmiany są już w tabeli i w „Rok po roku”</span></div>
            <button className="btn small" onClick={() => setForm(true)}>+ Dodaj zmianę</button>
          </div>
          <div className="tp-plan">
            {YEARS.filter((y) => accepted.some((c) => c.year === y)).map((y) => (
              <div key={y} className="tp-py">
                <b className="tp-pyl">{y}</b>
                <div className="stack" style={{ gap: 6, flex: 1, minWidth: 0 }}>
                  {accepted.filter((c) => c.year === y).map((c) => {
                    const I = KICON[c.kind];
                    return (
                      <div key={c.id} className="tp-row" style={{ ["--k" as string]: KCOLOR[c.kind] }}>
                        <span className="chg-ic"><I /></span>
                        <span className="mini-t"><b>{c.title}</b><span>{posName(c.pos)} · {KIND[c.kind].verb}</span></span>
                        <Effect c={c} />
                        <span className="tp-act">
                          <button className="link" onClick={() => onSlot(c.pos, c.year)}>Pokaż</button>
                          <button className="link muted" onClick={() => setChangeStatus(c.id, "proposed")}>Cofnij</button>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            {!accepted.length && <p className="sm muted" style={{ margin: 0, padding: "4px 2px" }}>Na razie plan to same zastępstwa. Przyjmij propozycję albo dodaj własną zmianę: automatyzację, przejęcie obowiązków, mniejszy zespół albo nowe miejsca.</p>}
          </div>
          {rejected.length > 0 && (
            <details className="tp-rej">
              <summary className="xs muted">Odrzucone · {rejected.length}</summary>
              {rejected.map((c) => <div key={c.id} className="row xs" style={{ padding: "4px 0" }}><span style={{ flex: 1 }}>{c.title}</span><button className="link" onClick={() => setChangeStatus(c.id, "proposed")}>Przywróć</button></div>)}
            </details>
          )}
        </section>
      </div>

      {form && <ChangeForm positions={basePositions.map((p) => ({ ...p, out: Object.fromEntries(YEARS.map((y) => [y, freeOut(positions.find((x) => x.id === p.id) ?? p, y, taken)])) }))} onClose={() => setForm(false)} onSave={(c) => { addChanges([c], "accepted"); setForm(false); say(`W planie: ${c.title}`); }} />}
    </div>
  );
}

/* ---------- Ręczne dodanie zmiany ---------- */

function ChangeForm({ positions, onClose, onSave }: { positions: { id: string; name: string; out: Record<number, number> }[]; onClose: () => void; onSave: (c: Change) => void }) {
  const [kind, setKind] = useState<ChangeKind>("nowe");
  const [pos, setPos] = useState(positions[0]?.id ?? "");
  const [isNew, setIsNew] = useState(false);
  const [np, setNp] = useState({ name: "", dept: "Produkcja", fields: "" });
  const [to, setTo] = useState(positions[1]?.id ?? "");
  const [year, setYear] = useState(2028);
  const [count, setCount] = useState(1);
  const [title, setTitle] = useState("");
  const [why, setWhy] = useState("");
  const [capex, setCapex] = useState("");
  const p = positions.find((x) => x.id === pos);
  const outYears = useMemo(() => YEARS.filter((y) => (p?.out[y] ?? 0) > 0), [p]);
  const cutting = kind !== "nowe";
  const y = cutting && !outYears.includes(year) ? outYears[0] : year;
  const maxN = cutting ? p?.out[y ?? 0] ?? 0 : 5;
  const ok = (cutting ? Boolean(y && maxN) : isNew ? np.name.trim().length > 2 && np.fields.trim() : Boolean(p)) && (kind !== "przejecie" || (to && to !== pos));
  const name = isNew && kind === "nowe" ? np.name : p?.name ?? "";

  const save = () => {
    const id = `k-${Date.now()}`;
    const newPos = isNew && kind === "nowe" ? { id: `n${Date.now().toString(36)}`, name: np.name.trim(), dept: np.dept, fields: np.fields.split(",").map((f) => f.trim()).filter(Boolean) } : undefined;
    onSave({
      id, kind, pos: newPos?.id ?? pos, year: y ?? year, count: Math.max(1, Math.min(count, maxN || 1)), to: kind === "przejecie" ? to : undefined, newPos,
      title: title.trim() || `${KIND[kind].name}: ${name}`, why: why.trim() || KIND[kind].verb, capex: capex ? Number(capex) : undefined, by: "kadry",
    });
  };

  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer" aria-label="Nowa zmiana w zespole">
        <div className="drawer-h">
          <div style={{ flex: 1 }}><span className="eyebrow">Zmiana w zespole</span><h2 className="title" style={{ fontSize: 21 }}>{KIND[kind].name}</h2><span className="sm muted">{KIND[kind].verb}</span></div>
          <button className="x" onClick={onClose} aria-label="Zamknij">×</button>
        </div>
        <form className="drawer-b" onSubmit={(e) => { e.preventDefault(); if (ok) save(); }}>
          <div className="kindpick">
            {(Object.keys(KIND) as ChangeKind[]).map((k) => {
              const I = KICON[k];
              return <button type="button" key={k} className={kind === k ? "on" : undefined} style={{ ["--k" as string]: KCOLOR[k] }} onClick={() => setKind(k)}><I /><span>{KIND[k].name}</span></button>;
            })}
          </div>
          {kind === "nowe" && (
            <div className="seg" role="group" aria-label="Stanowisko">
              <button type="button" className={!isNew ? "on" : undefined} onClick={() => setIsNew(false)}>Istniejące stanowisko</button>
              <button type="button" className={isNew ? "on" : undefined} onClick={() => setIsNew(true)}>Nowe stanowisko</button>
            </div>
          )}
          {kind === "nowe" && isNew ? (
            <>
              <label className="field">Nazwa stanowiska<input value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} placeholder="np. Inżynier ds. wychwytu CO₂" /></label>
              <label className="field">Dział<select value={np.dept} onChange={(e) => setNp({ ...np, dept: e.target.value })}>{["Produkcja", "Utrzymanie ruchu", "Laboratorium", "Kamieniołom"].map((d) => <option key={d}>{d}</option>)}</select></label>
              <label className="field">Kierunki studiów (po przecinku)<input value={np.fields} onChange={(e) => setNp({ ...np, fields: e.target.value })} placeholder="np. Inżynieria chemiczna, Energetyka" /></label>
            </>
          ) : (
            <label className="field">Stanowisko<select value={pos} onChange={(e) => setPos(e.target.value)}>{positions.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          )}
          {kind === "przejecie" && (
            <label className="field">Kto przejmuje obowiązki<select value={to} onChange={(e) => setTo(e.target.value)}>{positions.filter((x) => x.id !== pos).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          )}
          <div className="form2">
            <label className="field">{cutting ? "Rok odejścia" : "Od roku"}
              <select value={y ?? ""} onChange={(e) => setYear(+e.target.value)} disabled={cutting && !outYears.length}>
                {(cutting ? outYears : YEARS).map((x) => <option key={x} value={x}>{x}{cutting ? ` (wolne bez następcy: ${p?.out[x]})` : ""}</option>)}
              </select>
            </label>
            <label className="field">Liczba miejsc<input type="number" min={1} max={maxN || 1} value={count} onChange={(e) => setCount(+e.target.value)} /></label>
          </div>
          {cutting && !outYears.length && <span className="xs gapc">Na tym stanowisku nie ma wolnych zwalnianych miejsc do 2034 (odejścia mają już następców albo zmiany w planie).</span>}
          <label className="field">Tytuł<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`${KIND[kind].name}: ${name}`} /></label>
          <label className="field">Uzasadnienie<textarea rows={3} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Dlaczego: co się zmienia w zakładzie, skąd decyzja" /></label>
          {kind !== "redukcja" && <label className="field">Koszt jednorazowy (zł, opcjonalnie)<input type="number" value={capex} onChange={(e) => setCapex(e.target.value)} placeholder={kind === "auto" ? "np. 1400000" : "np. 0"} /></label>}
          <span className="xs muted">{kind === "nowe" ? `Nowe miejsca pojawią się w tabeli jako zielone „+”. Kandydatów ocenimy profilem „Nowe stanowisko” z kryteriów dopasowania.` : "Miejsce zniknie z planu jako przekreślone „−”. Bez zwolnień: zespół zmienia się przy odejściu."}</span>
          <button className="btn" disabled={!ok}>Dodaj do planu</button>
        </form>
      </aside>
    </>
  );
}
