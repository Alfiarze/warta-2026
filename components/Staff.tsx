"use client";

import { useMemo, useRef, useState } from "react";
import { POSITIONS, TODAY, YEARS, slots, type Person } from "@/lib/mock";
import { FIELDS, readExport, type ImportResult } from "@/lib/importer";
import { A } from "@/lib/router";
import { useStore } from "@/lib/store";
import { EARLY_AGE, PLAN_FROM, PLAN_TO, RETIRE_AGE, ageOf, forecast, norm, outsOf, retireAge, sampleExport, seniority, toCsv, withOuts, type Employee, type Forecast } from "@/lib/staff";

const dmy = (iso: string) => iso.split("-").reverse().join(".");
const lat = (n: number) => (n === 1 ? "rok" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "lata" : "lat");
const osob = (n: number) => (n === 1 ? "osoba" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "osoby" : "osób");
const miejsc = (n: number) => (n === 1 ? "miejsce" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "miejsca" : "miejsc");
const posName = (id?: string) => POSITIONS.find((p) => p.id === id)?.name;
/** Koniec bieżącego kwartału: termin kolejnego eksportu. */
const quarterEnd = (iso: string) => { const d = new Date(iso); const m = Math.floor(d.getMonth() / 3) * 3 + 3; return new Date(Date.UTC(d.getFullYear(), m, 0)).toISOString().slice(0, 10); };
const daysSince = (iso: string) => Math.floor((Date.parse(TODAY) - Date.parse(iso)) / 864e5);

type Show = "plan" | "wszyscy" | "korekty";
type Cell = { pos: string; year: number | "later" } | null;

/** Aktualni pracownicy: eksport z systemu kadrowo-płacowego → rok osiągnięcia wieku emerytalnego → plan sukcesji. */
export default function Staff() {
  const { staff, staffMeta, forecast: fc, overrides, titleMap, mapTitle, people, positions, updatePerson, say } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<ImportResult | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const [show, setShow] = useState<Show>("plan");
  const [dept, setDept] = useState("");
  const [pos, setPos] = useState("");
  const [q, setQ] = useState("");
  const [cell, setCell] = useState<Cell>(null);

  const inPlan = fc.filter((x) => x.pos);
  const leaving = inPlan.filter((x) => x.year <= PLAN_TO);
  const unmapped = [...new Set(fc.filter((x) => x.pos === undefined).map((x) => x.e.title))];
  const depts = [...new Set(staff.map((e) => e.dept))].sort();
  const slotIds = new Set(slots(people, positions).map((s) => s.id));
  const orphans = people.filter((p) => p.slot && !slotIds.has(p.slot));
  const age = daysSince(staffMeta.date);

  const list = fc
    .filter((x) => (show === "plan" ? x.pos && x.year <= PLAN_TO : show === "korekty" ? x.override : true)
      && (!dept || x.e.dept === dept)
      && (!pos || (pos === "_none" ? x.pos === "" : pos === "_map" ? x.pos === undefined : x.pos === pos))
      && (!cell || (x.pos === cell.pos && (cell.year === "later" ? x.year > PLAN_TO : x.year === cell.year)))
      && (!q || `${x.e.id} ${x.e.title} ${x.e.dept}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => a.year - b.year || (a.pos ?? "~").localeCompare(b.pos ?? "~") || a.e.id.localeCompare(b.e.id));

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setPreview(await readExport(f));
    if (fileRef.current) fileRef.current.value = "";
  };
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([toCsv(staff)], { type: "text/csv;charset=utf-8" }));
    a.download = `pracownicy_${TODAY}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const tryOrphan = (p: Person) => {
    const id = p.slot!.split("-")[0];
    const free = slots(people, positions).find((s) => s.pos.id === id && !s.person);
    if (!free) return;
    updatePerson(p.id, { slot: free.id, history: [["dziś", `Przeniesiony na zwalniane miejsce: ${free.pos.name}, ${free.year}`], ...p.history] });
    say(`${p.name}: następca na ${free.pos.name.toLowerCase()}, ${free.year}`);
  };

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Aktualni pracownicy · eksport z {dmy(staffMeta.date)}</span>
          <h1 className="title">Kto i kiedy osiąga wiek emerytalny</h1>
          <p className="lead">Eksport z systemu kadrowo-płacowego. Z każdego wiersza bierzemy tylko pola potrzebne do prognozy: stanowisko, dział, staż, umowę, rok urodzenia, płeć i prawo do wcześniejszej emerytury. Wynik zasila <A href="/" className="link" style={{ fontSize: "inherit" }}>plan sukcesji 2027–2034</A>.</p>
        </div>
        <div className="row">
          <button className="btn ghost small" onClick={download}>Pobierz jako CSV</button>
          <button className="btn" onClick={() => fileRef.current?.click()}>Wgraj nowy eksport</button>
          <input ref={fileRef} type="file" accept=".csv,.xlsx,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </div>
      </div>

      <div className="box soft st-src">
        <span className="sm"><b>{staffMeta.file}</b> · {staffMeta.rows} {osob(staffMeta.rows)} · wgrany {dmy(staffMeta.date)}</span>
        {age > 92 ? <span className="chip warn">eksport starszy niż kwartał: wgraj nowy</span> : <span className="xs muted">Kolejny eksport po końcu kwartału, {dmy(quarterEnd(TODAY))}. Plan zaktualizuje się sam.</span>}
        <span className="spacer" />
        <button className="link" onClick={() => setPreview({ file: `eksport_kadry_${quarterEnd(TODAY)}.xlsx (przykład)`, rows: sampleExport(staff), columns: FIELDS.map((f) => ({ field: f.id, header: f.label })), ignored: ["Imię", "Nazwisko", "Wynagrodzenie zasadnicze"], skipped: [{ line: 41, reason: "brak lub błędny rok urodzenia" }] })}>
          Wypróbuj na przykładowym eksporcie
        </button>
      </div>

      <div className="stats">
        <div className="card stat"><span className="eyebrow">Pracownicy</span><b>{staff.length}</b><span className="sm muted">w ostatnim eksporcie</span></div>
        <div className="card stat"><span className="eyebrow">Na stanowiskach z planu</span><b>{inPlan.length}</b><span className="sm muted">inżynierskich, {staff.length - inPlan.length} poza planem</span></div>
        <div className="card stat gap"><span className="eyebrow">Odejdą 2027–2034</span><b>{leaving.length}</b><span className="sm muted">{miejsc(leaving.length)} w planie sukcesji</span></div>
        <div className="card stat"><span className="eyebrow">Korekty kadr</span><b>{Object.keys(overrides).length}</b><span className="sm muted">ręcznie zmienione lata</span></div>
      </div>

      {unmapped.length > 0 && (
        <div className="box gapbox">
          <span className="eyebrow gapc">Nowe stanowiska w eksporcie · przypisz do planu</span>
          <span className="sm">Tych nazw stanowisk nie ma jeszcze w słowniku. Do czasu przypisania nie liczą się do planu sukcesji.</span>
          {unmapped.map((t) => (
            <label key={t} className="st-map">
              <span className="sm"><b>{t}</b> · {fc.filter((x) => x.e.title === t).length} {osob(fc.filter((x) => x.e.title === t).length)}</span>
              <select defaultValue="?" onChange={(e) => { mapTitle(t, e.target.value); say(e.target.value ? `${t} → ${posName(e.target.value)}` : `${t}: poza planem`); }}>
                <option value="?" disabled>wybierz…</option>
                {POSITIONS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                <option value="">poza planem (nie inżynierskie)</option>
              </select>
            </label>
          ))}
        </div>
      )}

      {orphans.length > 0 && (
        <div className="box gapbox">
          <span className="eyebrow gapc">Następcy bez miejsca</span>
          <span className="sm">Prognoza się zmieniła i miejsce, do którego przypisano następcę, zniknęło albo przesunęło się.</span>
          {orphans.map((p) => {
            const id = p.slot!.split("-")[0];
            const free = slots(people, positions).find((s) => s.pos.id === id && !s.person);
            return (
              <div key={p.id} className="row">
                <span className="sm"><b>{p.name}</b> · było: {posName(id)}, {p.slot!.split("-")[1]}</span>
                <span className="spacer" />
                {free ? <button className="btn small soft" onClick={() => tryOrphan(p)}>Przenieś na {free.year}</button> : <span className="xs muted">brak wolnego miejsca na tym stanowisku</span>}
              </div>
            );
          })}
        </div>
      )}

      <section className="card">
        <div className="card-h">
          <div className="stack" style={{ gap: 2 }}>
            <b>Prognoza zwalnianych miejsc</b>
            <span className="xs muted">Liczba osób, które osiągną wiek emerytalny na stanowisku w danym roku (z korektami kadr). Kliknij liczbę, żeby zobaczyć osoby.</span>
          </div>
          <A href="/" className="btn ghost small">Plan sukcesji →</A>
        </div>
        <div className="plan">
          <table className="fc">
            <thead><tr><th>Stanowisko w planie</th>{YEARS.map((y) => <th key={y}><b>{y}</b></th>)}<th><b>później</b></th></tr></thead>
            <tbody>
              {positions.map((p) => {
                const later = inPlan.filter((x) => x.pos === p.id && x.year > PLAN_TO).length;
                return (
                  <tr key={p.id}>
                    <td className="pos"><b>{p.name}</b><span>{p.dept} · {inPlan.filter((x) => x.pos === p.id).length} {osob(inPlan.filter((x) => x.pos === p.id).length)}</span></td>
                    {YEARS.map((y) => {
                      const n = p.out[y] ?? 0;
                      const on = cell?.pos === p.id && cell.year === y;
                      return <td key={y}>{n ? <button className={`fc-n${on ? " on" : ""}`} onClick={() => { setCell(on ? null : { pos: p.id, year: y }); setShow("wszyscy"); }}>{n}</button> : <span className="fc-0">·</span>}</td>;
                    })}
                    <td>{later ? <button className={`fc-n later${cell?.pos === p.id && cell.year === "later" ? " on" : ""}`} onClick={() => { setCell(cell?.pos === p.id && cell.year === "later" ? null : { pos: p.id, year: "later" }); setShow("wszyscy"); }}>{later}</button> : <span className="fc-0">·</span>}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot><tr><td>Razem w roku</td>{YEARS.map((y) => <td key={y}><b>{leaving.filter((x) => x.year === y).length}</b></td>)}<td>{inPlan.length - leaving.length}</td></tr></tfoot>
          </table>
        </div>
      </section>

      <div className="filters">
        <div className="seg" role="group" aria-label="Kogo pokazać">
          {([["plan", "Odchodzą do 2034"], ["wszyscy", "Wszyscy"], ["korekty", "Z korektą kadr"]] as [Show, string][]).map(([k, l]) => (
            <button key={k} className={show === k ? "on" : undefined} onClick={() => { setShow(k); setCell(null); }}>{l}</button>
          ))}
        </div>
        <label className="field">Szukaj<input className="finput" value={q} onChange={(e) => setQ(e.target.value)} placeholder="nr ewidencyjny, stanowisko" /></label>
        <label className="field">Dział<select value={dept} onChange={(e) => setDept(e.target.value)}><option value="">wszystkie</option>{depts.map((d) => <option key={d}>{d}</option>)}</select></label>
        <label className="field">Stanowisko w planie<select value={pos} onChange={(e) => setPos(e.target.value)}>
          <option value="">wszystkie</option>{POSITIONS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          <option value="_none">poza planem</option>{unmapped.length > 0 && <option value="_map">do przypisania</option>}
        </select></label>
      </div>

      <section className="card" style={{ overflowX: "auto" }}>
        <div className="card-h">
          <span className="sm"><b>{list.length}</b> {osob(list.length)} na liście{cell && <> · {posName(cell.pos)}, {cell.year === "later" ? `po ${PLAN_TO}` : cell.year} <button className="link" onClick={() => setCell(null)}>wyczyść</button></>}</span>
          <span className="xs muted">Kliknij wiersz, żeby poprawić szacunek.</span>
        </div>
        <table className="people etable" style={{ minWidth: 920 }}>
          <thead><tr><th style={{ width: 90 }}>Nr ewid.</th><th style={{ width: "30%" }}>Stanowisko</th><th>Staż</th><th>Umowa</th><th>Urodzony</th><th>Wiek emerytalny</th><th>Odejście</th></tr></thead>
          <tbody>
            {list.map((x) => <Row key={x.e.id} x={x} onOpen={() => setEdit(x.e.id)} />)}
            {!list.length && <tr><td colSpan={7} className="sm muted">Nikt nie pasuje do filtrów.</td></tr>}
          </tbody>
        </table>
      </section>

      <p className="xs muted">
        Wiek emerytalny: {RETIRE_AGE.K} lat kobiety, {RETIRE_AGE.M} lat mężczyźni; z prawem do wcześniejszej emerytury (np. pomostowej) {EARLY_AGE.K} i {EARLY_AGE.M} lat.
        Kto już ma wiek emerytalny i pracuje dalej, liczymy w {PLAN_FROM}, dopóki kadry nie wpiszą innego roku. Korekty przechodzą na kolejne eksporty po numerze ewidencyjnym.
        Imion, nazwisk i płac z eksportu nie zapisujemy. Słownik stanowisk: {Object.values(titleMap).filter(Boolean).length} nazw z systemu kadrowego przypisanych do {POSITIONS.length} stanowisk planu.
      </p>

      {edit && <EditDrawer id={edit} onClose={() => setEdit(null)} />}
      {preview && <ImportDrawer r={preview} onClose={() => setPreview(null)} />}
    </>
  );
}

function Row({ x, onOpen }: { x: Forecast; onOpen: () => void }) {
  const { e } = x;
  const s = seniority(e);
  return (
    <tr className="p" onClick={onOpen} tabIndex={0} onKeyDown={(k) => k.key === "Enter" && onOpen()}>
      <td className="sm"><b>{e.id}</b></td>
      <td><div className="who"><div><b>{e.title}</b><span>{e.dept}{x.pos ? (norm(e.title) !== norm(posName(x.pos)!) ? ` · w planie: ${posName(x.pos)}` : "") : x.pos === "" ? " · poza planem" : ""}</span></div></div>
        {x.pos === undefined && <span className="chip gap">do przypisania</span>}</td>
      <td className="sm" style={{ whiteSpace: "nowrap" }}>{s === null ? "–" : `${s} ${lat(s)}`}</td>
      <td>{e.contract === "określony" ? <span className="chip warn" title="Miejsce może zwolnić się wcześniej">czas określony</span> : <span className="sm muted">nieokreślony</span>}</td>
      <td className="sm" style={{ whiteSpace: "nowrap" }}>{e.born} · {ageOf(e)} {lat(ageOf(e))} · {e.sex}</td>
      <td className="sm">{retireAge(e)} lat{e.early && <span className="chip info" style={{ marginLeft: 6 }}>wcześniejsza</span>}</td>
      <td>
        <span className="st-yr">
          <b className={x.pos && x.year <= PLAN_TO ? "gapc" : undefined}>{x.year}</b>
          {x.override ? <span className="chip ok" title={x.override.note}>korekta kadr · szac. {Math.max(x.est, PLAN_FROM)}</span>
            : x.eligible ? <span className="chip warn">ma już wiek ({x.est})</span> : <span className="xs muted">szacunek</span>}
        </span>
      </td>
    </tr>
  );
}

function EditDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const { forecast: fc, setOverride, say } = useStore();
  const x = fc.find((f) => f.e.id === id);
  const [year, setYear] = useState(x ? x.override?.year ?? x.year : PLAN_FROM);
  const [note, setNote] = useState(x?.override?.note ?? "");
  if (!x) return null;
  const { e } = x;
  const est = Math.max(x.est, PLAN_FROM);
  const save = () => {
    if (year === est && !note.trim()) { setOverride(e.id, null); say(`${e.id}: bez korekty, szacunek ${est}`); onClose(); return; }
    setOverride(e.id, { year, note: note.trim() || "Korekta kadr", when: TODAY });
    say(x.pos ? `Plan sukcesji: ${posName(x.pos)!.toLowerCase()}, ${x.year} → ${year > PLAN_TO ? `po ${PLAN_TO}` : year}` : `Zapisano korektę: ${e.id}`);
    onClose();
  };
  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer" aria-label="Korekta szacunku">
        <div className="drawer-h">
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
            <span className="eyebrow">Nr ewidencyjny {e.id}</span>
            <h2 className="title" style={{ fontSize: 22 }}>{e.title}</h2>
            <span className="sm muted">{e.dept}{x.pos ? ` · w planie: ${posName(x.pos)}` : x.pos === "" ? " · poza planem sukcesji" : " · stanowisko do przypisania"}</span>
          </div>
          <button className="x" onClick={onClose} aria-label="Zamknij">×</button>
        </div>
        <div className="drawer-b">
          <div className="box soft">
            <span className="eyebrow">Szacunek z eksportu</span>
            <span className="sm">Rok urodzenia {e.born} + {retireAge(e)} lat ({e.sex === "K" ? "kobieta" : "mężczyzna"}{e.early ? ", prawo do wcześniejszej emerytury" : ""}) = <b>{x.est}</b></span>
            {x.eligible && <span className="sm">Ma już wiek emerytalny i pracuje dalej. W planie liczymy {PLAN_FROM}.</span>}
            <span className="xs muted">Staż: {seniority(e) ?? "–"} lat{e.hired ? ` (od ${dmy(e.hired)})` : ""} · umowa na czas {e.contract}{e.contract === "określony" ? ": miejsce może zwolnić się wcześniej" : ""}</span>
          </div>
          <div className="stack" style={{ gap: 10 }}>
            <span className="eyebrow">Korekta kadr</span>
            <span className="sm">Wpisz rok, jeśli wiesz więcej niż eksport, np. pracownik chce pracować dłużej albo odejść wcześniej.</span>
            <label className="field">Planowany rok odejścia
              <input type="number" min={PLAN_FROM} max={2050} value={year} onChange={(ev) => setYear(Math.max(PLAN_FROM, +ev.target.value || PLAN_FROM))} />
            </label>
            <div className="row">
              {[-1, 1, 2, 3].map((d) => <button key={d} className="btn small ghost" onClick={() => setYear(Math.max(PLAN_FROM, est + d))}>{d > 0 ? `+${d}` : d} {d === 1 || d === -1 ? "rok" : "lata"}</button>)}
              <button className="btn small ghost" onClick={() => setYear(est)}>jak szacunek</button>
            </div>
            <label className="field">Skąd wiadomo<textarea rows={3} value={note} onChange={(ev) => setNote(ev.target.value)} placeholder="np. rozmowa z kierownikiem działu, 11.2026" /></label>
            {x.pos && year !== x.year && <span className="sm">W planie sukcesji miejsce na stanowisku <b>{posName(x.pos)!.toLowerCase()}</b> przesunie się z {x.year} na {year > PLAN_TO ? `po ${PLAN_TO} (wypada z planu)` : year}.</span>}
            {x.override && <span className="xs muted">Korekta z {dmy(x.override.when)}: {x.override.note}</span>}
            <div className="row">
              <button className="btn" onClick={save}>Zapisz</button>
              {x.override && <button className="btn ghost" onClick={() => { setOverride(e.id, null); say(`${e.id}: wrócono do szacunku ${est}`); onClose(); }}>Usuń korektę</button>}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

/** Podgląd nowego eksportu przed zastosowaniem: kolumny, pominięte wiersze, zmiany i wpływ na plan. */
function ImportDrawer({ r, onClose }: { r: ImportResult; onClose: () => void }) {
  const { staff, overrides, titleMap, forecast: fc, people, applyImport, say } = useStore();
  const diff = useMemo(() => {
    const old = new Map(staff.map((e) => [e.id, e]));
    const ids = new Set(r.rows.map((e) => e.id));
    const KEYS: [keyof Employee, string][] = [["title", "stanowisko"], ["dept", "dział"], ["born", "rok urodzenia"], ["sex", "płeć"], ["early", "wcześniejsza emerytura"], ["contract", "umowa"]];
    const added = r.rows.filter((e) => !old.has(e.id));
    const removed = staff.filter((e) => !ids.has(e.id));
    const changed = r.rows.flatMap((e) => { const o = old.get(e.id); const what = o ? KEYS.filter(([k]) => o[k] !== e[k]).map(([, l]) => l) : []; return what.length ? [{ e, what }] : []; });
    const next = forecast(r.rows, overrides, titleMap);
    const after = withOuts(outsOf(next));
    const afterIds = new Set(slots(people, after).map((s) => s.id));
    return {
      added, removed, changed, next,
      dropped: Object.keys(overrides).filter((id) => !ids.has(id)),
      unmapped: [...new Set(next.filter((x) => x.pos === undefined).map((x) => x.e.title))],
      orphans: people.filter((p) => p.slot && !afterIds.has(p.slot)),
    };
  }, [r, staff, overrides, titleMap, people]);
  const count = (f: Forecast[], y: number) => f.filter((x) => x.pos && x.year === y).length;

  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer wide" aria-label="Podgląd eksportu">
        <div className="drawer-h">
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
            <span className="eyebrow">Nowy eksport z kadr</span>
            <h2 className="title" style={{ fontSize: 22, wordBreak: "break-word" }}>{r.file}</h2>
            {!r.error && <span className="sm muted">{r.rows.length} {osob(r.rows.length)} · sprawdź i zastosuj</span>}
          </div>
          <button className="x" onClick={onClose} aria-label="Zamknij">×</button>
        </div>
        <div className="drawer-b">
          {r.error ? (
            <>
              <div className="box gapbox"><b className="sm gapc">Nie można wczytać pliku</b><span className="sm">{r.error}</span></div>
              <ColumnHelp />
            </>
          ) : (
            <>
              <div className="stack" style={{ gap: 8 }}>
                <span className="eyebrow">Rozpoznane kolumny</span>
                <div className="st-cols">
                  {r.columns.map((c) => {
                    const f = FIELDS.find((x) => x.id === c.field)!;
                    return <span key={c.field} className={`chip ${c.header ? "ok" : f.required ? "gap" : ""}`} title={c.header ?? "brak w pliku"}>{c.header ? "✓" : "–"} {f.label}</span>;
                  })}
                </div>
                {!r.columns.find((c) => c.field === "id")?.header && <span className="sm gapc">Brak numeru ewidencyjnego: korekty kadr nie przejdą na ten eksport.</span>}
                {r.ignored.length > 0 && <span className="xs muted">Pomijamy (niepotrzebne do prognozy): {r.ignored.join(", ")}</span>}
                {r.skipped.length > 0 && <span className="xs gapc">Pominięte wiersze: {r.skipped.slice(0, 6).map((s) => `${s.line} (${s.reason})`).join(", ")}{r.skipped.length > 6 ? ` i ${r.skipped.length - 6} innych` : ""}</span>}
              </div>

              {diff.removed.length > staff.length * 0.3 && (
                <div className="box gapbox"><b className="sm gapc">Brakuje {diff.removed.length} z {staff.length} osób z poprzedniego eksportu</b><span className="sm">Czy to pełny eksport wszystkich pracowników? Plan sukcesji przeliczy się tylko z osób w tym pliku.</span></div>
              )}
              <div className="slotsum">
                <div className="okc"><b>{diff.added.length}</b><span>nowych osób</span></div>
                <div className="gapc"><b>{diff.removed.length}</b><span>nie ma w eksporcie</span></div>
                <div><b>{diff.changed.length}</b><span>ze zmianą danych</span></div>
              </div>
              {(diff.added.length > 0 || diff.removed.length > 0 || diff.changed.length > 0) && (
                <div className="stack st-diff" style={{ gap: 4 }}>
                  {diff.added.slice(0, 8).map((e) => <span key={"a" + e.id} className="sm"><span className="okc">+</span> {e.id} · {e.title} · ur. {e.born}</span>)}
                  {diff.removed.slice(0, 8).map((e) => <span key={"r" + e.id} className="sm"><span className="gapc">−</span> {e.id} · {e.title} · {fc.find((x) => x.e.id === e.id)?.pos ? `w planie ${fc.find((x) => x.e.id === e.id)!.year}: miejsce zwolniło się już teraz` : "poza planem"}</span>)}
                  {diff.changed.slice(0, 8).map(({ e, what }) => <span key={"c" + e.id} className="sm"><span className="infoc">~</span> {e.id} · {e.title}: {what.join(", ")}</span>)}
                </div>
              )}

              <div className="stack" style={{ gap: 8 }}>
                <span className="eyebrow">Wpływ na plan sukcesji</span>
                <div className="st-years">
                  {YEARS.map((y) => {
                    const a = count(fc, y), b = count(diff.next, y);
                    return <div key={y} className={a !== b ? "chg" : undefined}><span className="xs muted">{y}</span><b>{b}</b><span className="xs">{a === b ? "bez zmian" : `było ${a}`}</span></div>;
                  })}
                </div>
                {diff.unmapped.length > 0 && <span className="sm gapc">Nowe nazwy stanowisk do przypisania: {diff.unmapped.join(", ")}. Przypiszesz je po zastosowaniu.</span>}
                {diff.dropped.length > 0 && <span className="sm">Korekty kadr dla osób spoza eksportu zostaną usunięte: {diff.dropped.join(", ")}.</span>}
                {Object.keys(overrides).length - diff.dropped.length > 0 && <span className="xs muted">Zostaje {Object.keys(overrides).length - diff.dropped.length} korekt kadr (po numerze ewidencyjnym).</span>}
                {diff.orphans.length > 0 && <span className="sm gapc">Następcy, których miejsce się przesunie: {diff.orphans.map((p) => p.name).join(", ")}.</span>}
              </div>

              <div className="row">
                <button className="btn" disabled={!r.rows.length} onClick={() => {
                  applyImport(r);
                  const n = r.rows.length ? forecast(r.rows, overrides, titleMap).filter((x) => x.pos && x.year <= PLAN_TO).length : 0;
                  say(`Plan sukcesji zaktualizowany: ${n} ${miejsc(n)} do obsadzenia 2027–2034`);
                  onClose();
                }}>Zastosuj i zaktualizuj plan</button>
                <button className="btn ghost" onClick={onClose}>Anuluj</button>
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  );
}

function ColumnHelp() {
  return (
    <div className="box soft">
      <span className="eyebrow">Czego szukamy w pliku</span>
      <span className="sm">Pierwszy arkusz pliku .xlsx albo CSV (średnik, przecinek lub tabulator, UTF-8 albo Windows-1250), wiersz nagłówków z kolumnami:</span>
      <ul className="sm" style={{ margin: 0, paddingLeft: 18 }}>
        {FIELDS.map((f) => <li key={f.id}><b>{f.label}</b>{f.required ? " (wymagana)" : ""}</li>)}
      </ul>
      <span className="xs muted">Najprościej: „Pobierz jako CSV” daje plik w dobrym układzie.</span>
    </div>
  );
}
