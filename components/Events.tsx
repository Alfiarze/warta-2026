"use client";

import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { CITIES, EVENT_TYPES, MONTHS_NOM, PLANT, TODAY, UNIS, kmBetween, shortDate, type EventType, type Guest, type Person, type WEvent } from "@/lib/mock";
import { useStore } from "@/lib/store";
import LiveMap, { type MapMarker } from "./LiveMap";
import Scout, { useSignals, type PlanInit } from "./Scout";
import { Avatar, StepChip } from "./ui";

const LAYERS = {
  studia: { label: "Gdzie studiują", color: "#1d4f8f", hint: "rok akademicki: targi, prelekcje, konkurs na uczelni" },
  dom: { label: "Skąd pochodzą", color: "#3f7a12", hint: "święta i wakacje: spotkania, gdy wracają do domu" },
  sygnaly: { label: "Sygnały z 12 mies.", color: "#c2410c", hint: "gdzie realnie spotkaliśmy studentów" },
  uczelnie: { label: "Uczelnie", color: "#04243e", hint: "uczelnie partnerskie, także te bez kontaktów" },
} as const;
type Layer = keyof typeof LAYERS;

const osoby = (n: number) => `${n} ${n === 1 ? "osoba" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "osoby" : "osób"}`;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

type Row = {
  name: string; lat: number; lon: number; km: number; studying: Person[]; from: Person[]; sig12: number; unis: string[];
  next?: WEvent; last?: WEvent; score: number; todo: { text: string; kind: "ok" | "go" | "info"; type?: EventType };
};

export default function Events() {
  const [tab, setTab] = useState<"mapa" | "lista" | "ai">("mapa");
  const [form, setForm] = useState<PlanInit | null>(null);
  const sig = useSignals();
  const fresh = sig.state && sig.state !== "off" ? sig.state.signals.filter((s) => s.status === "new").length : 0;
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); setForm(null); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Wydarzenia i wyjazdy</span>
          <h1 className="title">Gdzie i kiedy spotykamy studentów</h1>
          <p className="lead">W roku akademickim jedziemy tam, gdzie studiują. W święta i wakacje spotykamy się tam, skąd pochodzą. Każdy zapis kodem QR trafia z miejscowością do bazy, więc mapa uzupełnia się sama.</p>
        </div>
        <div className="row">
          <div className="seg" role="group" aria-label="Widok">
            <button className={tab === "mapa" ? "on" : undefined} onClick={() => setTab("mapa")}>Mapa i planowanie</button>
            <button className={tab === "lista" ? "on" : undefined} onClick={() => setTab("lista")}>Kalendarz wydarzeń</button>
            <button className={tab === "ai" ? "on" : undefined} onClick={() => setTab("ai")}>Asystent AI{fresh ? <span className="seg-n">{fresh}</span> : null}</button>
          </div>
          <button className="btn" onClick={() => setForm({ city: "Wieluń", type: "region" })}>+ Zaplanuj wydarzenie</button>
        </div>
      </div>
      {tab === "mapa" ? <Planning onPlan={(city, type) => setForm({ city, type })} onOpen={(id) => setOpen(id)} onCalendar={() => setTab("lista")} />
        : tab === "ai" ? <Scout sig={sig} onPlan={setForm} /> : <List onOpen={setOpen} />}
      {form && <EventForm init={form} onClose={() => setForm(null)} onSaved={(id) => {
        if (form.signal) sig.mark(form.signal, "planned");
        setForm(null); setTab("lista"); setOpen(id);
      }} />}
      {open && <EventDrawer id={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/* ---------- Planowanie wyjazdów: prawdziwa mapa z warstwami ---------- */

function Planning({ onPlan, onOpen, onCalendar }: { onPlan: (city: string, type: EventType) => void; onOpen: (id: string) => void; onCalendar: () => void }) {
  const { people, events, openProfile } = useStore();
  const [layer, setLayer] = useState<Layer>("studia");
  const [sel, setSel] = useState<string | null>(null);
  const [view, setView] = useState<"polska" | "region">("polska");
  const qr = useQr();

  const rows: Row[] = useMemo(() => Object.entries(CITIES).filter(([n]) => n !== "Trębaczew").map(([name, c]) => {
    const studying = people.filter((p) => UNIS[p.school]?.city === name && p.school !== "Liceum");
    const from = people.filter((p) => p.home === name);
    const here = events.filter((e) => e.city === name);
    const sig12 = here.filter((e) => e.date < TODAY && daysBetween(e.date, TODAY) <= 365).reduce((a, e) => a + (e.attended ?? e.guests.filter((g) => g.present).length), 0);
    const next = here.find((e) => e.date >= TODAY);
    const last = here.filter((e) => e.date < TODAY).at(-1);
    const unis = Object.entries(UNIS).filter(([k, u]) => u.city === name && k !== "Liceum").map(([k]) => k);
    const score = studying.length * 3 + from.length * 2 + Math.round(sig12 / 5) + (unis.length && !studying.length ? 2 : 0);
    let todo: Row["todo"];
    if (next) todo = { text: `Zaplanowane: ${next.title}, ${shortDate(next.date)}`, kind: "ok" };
    else if (studying.length >= 2) todo = { text: `Prelekcja lub targi na uczelni: ${osoby(studying.length)} tu studiuje`, kind: "go", type: "uczelnia" };
    else if (from.length >= 2) todo = { text: `Spotkanie w święta lub wakacje: ${osoby(from.length)} stąd pochodzi`, kind: "go", type: "region" };
    else if (unis.length && !studying.length) todo = { text: "Uczelnia bez kontaktów: nawiąż współpracę albo wejdź na targi", kind: "go", type: "uczelnia" };
    else todo = { text: "Obserwuj", kind: "info" };
    return { name, lat: c.lat, lon: c.lon, km: kmBetween(c, PLANT), studying, from, sig12, unis, next, last, score, todo };
  }).filter((r) => r.score > 0 || r.next).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)), [people, events]);

  const value = (r: Row) => (layer === "studia" ? r.studying.length : layer === "dom" ? r.from.length : layer === "sygnaly" ? r.sig12 : r.unis.length);
  const shown = rows.filter((r) => value(r) > 0);
  const top = new Set([...shown].sort((a, b) => value(b) - value(a)).slice(0, 6).map((r) => r.name));
  const cur = rows.find((r) => r.name === sel);
  const near = (r: Row) => rows.filter((o) => o !== r && kmBetween(o, r) <= 70).map((o) => `${o.name} (${kmBetween(o, r)} km)`).slice(0, 3);
  const markers: MapMarker[] = useMemo(() => shown.map((r) => ({ key: r.name, lat: r.lat, lon: r.lon, value: value(r), color: LAYERS[layer].color, label: top.has(r.name) || r.name === sel ? r.name : undefined, on: r.name === sel })),
    [shown.map((r) => r.name + value(r)).join(), layer, sel]); // eslint-disable-line react-hooks/exhaustive-deps
  const upcoming = events.filter((e) => e.date >= TODAY).slice(0, 5);
  const ppl = cur ? [...new Map([...cur.studying, ...cur.from].map((p) => [p.id, p])).values()] : [];

  return (
    <>
      <div className="evplan">
        <aside className="card upc">
          <div className="card-h"><h2 className="h2">Najbliższe wydarzenia</h2><button className="link" onClick={onCalendar}>Kalendarz →</button></div>
          <div className="upc-l">{upcoming.map((e) => <EventRow key={e.id} e={e} onOpen={onOpen} compact />)}</div>
          <div className="upc-qr">
            {qr && <img src={qr} alt="Kod QR do zapisu" />}
            <span className="stack" style={{ gap: 2 }}><b className="sm">Ogólny kod do zapisu</b><span className="xs muted">Na plakat i stoisko. Każdy zapis trafia na mapę z miejscowością.</span></span>
          </div>
        </aside>

        <section className="card mapcard">
          <div className="mapcard-h">
            <div className="seg" role="group" aria-label="Warstwa mapy">
              {(Object.keys(LAYERS) as Layer[]).map((k) => (
                <button key={k} className={k === layer ? "on" : undefined} onClick={() => setLayer(k)} aria-pressed={k === layer}>
                  <i className="lay-dot" style={{ background: LAYERS[k].color }} />{LAYERS[k].label}
                </button>
              ))}
            </div>
            <span className="spacer" />
            <div className="seg" role="group" aria-label="Zakres mapy">
              <button className={view === "polska" ? "on" : undefined} onClick={() => setView("polska")}>Polska</button>
              <button className={view === "region" ? "on" : undefined} onClick={() => setView("region")}>Region</button>
            </div>
          </div>
          <div className="mapwrap">
            <LiveMap markers={markers} onPick={setSel} view={view} />
            <div className="maplegend">
              <b><i style={{ background: LAYERS[layer].color }} />{LAYERS[layer].label}</b>
              <span>{LAYERS[layer].hint}</span>
              <span><i className="zone" />50 km od zakładu · kliknij koło, żeby zobaczyć miasto</span>
            </div>
            {cur && (
              <div className="citypop" role="dialog" aria-label={`Miasto: ${cur.name}`}>
                <div className="row" style={{ alignItems: "flex-start" }}>
                  <span className="stack" style={{ gap: 0, flex: 1 }}><b>{cur.name}</b><span className="xs muted">{cur.km} km od zakładu{cur.unis.length ? ` · uczelnia: ${cur.unis.join(", ")}` : ""}</span></span>
                  <button className="x" onClick={() => setSel(null)} aria-label="Zamknij">×</button>
                </div>
                <p className="sm" style={{ margin: 0 }}>
                  {cur.studying.length ? <>Tu studiuje <b>{osoby(cur.studying.length)}</b> z bazy. </> : null}
                  {cur.from.length ? <>Stąd pochodzi <b>{osoby(cur.from.length)}</b>. </> : null}
                  {cur.last ? <>Ostatnio byliśmy tu: {cur.last.title}, {shortDate(cur.last.date, true)}.</> : "Jeszcze nas tu nie było."}
                </p>
                <div className={`todo ${cur.todo.kind}`}>
                  <span className="sm">{cur.todo.text}</span>
                  {cur.next ? <button className="btn small ghost" onClick={() => onOpen(cur.next!.id)}>Otwórz</button>
                    : cur.todo.kind === "go" ? <button className="btn small" onClick={() => onPlan(cur.name, cur.todo.type ?? "region")}>Zaplanuj</button> : null}
                </div>
                <div className="stack" style={{ gap: 4 }}>
                  {ppl.slice(0, 5).map((p) => (
                    <button key={p.id} className="pop-p plain" onClick={() => openProfile(p.id)}>
                      <Avatar p={p} /><span className="mini-t"><b>{p.name}</b><span>{[cur.studying.includes(p) && `studiuje: ${p.school}`, cur.from.includes(p) && "pochodzi stąd"].filter(Boolean).join(" · ")}</span></span>
                    </button>
                  ))}
                  {ppl.length > 5 && <span className="xs muted">i {ppl.length - 5} więcej</span>}
                </div>
                <a className="link" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cur.name + ", Polska")}`} target="_blank" rel="noreferrer">Otwórz w Mapach Google ↗</a>
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="card" style={{ overflowX: "auto" }}>
        <div className="card-h">
          <div className="stack" style={{ gap: 2 }}>
            <h2 className="h2">Gdzie jechać: miasta, w których mamy kandydatów</h2>
            <span className="sm muted">Gdzie studiują, tam jedziemy w roku akademickim (targi, prelekcja). Skąd pochodzą, tam spotykamy się w święta i wakacje.</span>
          </div>
        </div>
        <table className="people ctable" style={{ minWidth: 860 }}>
          <thead><tr><th>Miasto</th><th>Studiuje tu</th><th>Pochodzi stąd</th><th>Ostatnio byliśmy</th><th>Co dalej</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className={`p${r.name === sel ? " sel" : ""}`} onClick={() => { setSel(r.name); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                <td><b>{r.name}</b><br /><span className="xs muted">{r.km} km od zakładu{r.unis.length ? ` · ${r.unis.join(", ")}` : ""}</span></td>
                <td>{r.studying.length || <span className="muted">–</span>}</td>
                <td>{r.from.length || <span className="muted">–</span>}</td>
                <td className="sm">{r.last ? <>{shortDate(r.last.date, true)}<br /><span className="xs muted">{r.last.title}</span></> : <span className="muted">nie byliśmy</span>}</td>
                <td className="sm" style={{ maxWidth: 320 }}>{r.next ? <span className="chip ok">{shortDate(r.next.date)}: {EVENT_TYPES[r.next.type].label.toLowerCase()}</span> : r.todo.text}</td>
                <td onClick={(e) => e.stopPropagation()}>{r.next ? <button className="btn small ghost" onClick={() => onOpen(r.next!.id)}>Wydarzenie</button> : r.todo.kind === "go" ? <button className="btn small" onClick={() => onPlan(r.name, r.todo.type ?? "region")}>Zaplanuj</button> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

function useQr() {
  const [qr, setQr] = useState("");
  useEffect(() => {
    const base = window.location.href.split("#")[0];
    QRCode.toDataURL(base.startsWith("http") ? `${base}#/zapis` : "https://example.com/zapis", { margin: 1, width: 240, color: { dark: "#04243e", light: "#ffffff" } }).then(setQr);
  }, []);
  return qr;
}

/* ---------- Kalendarz wydarzeń ---------- */

function List({ onOpen }: { onOpen: (id: string) => void }) {
  const { events } = useStore();
  const next = events.filter((e) => e.date >= TODAY);
  const past = [...events.filter((e) => e.date < TODAY)].reverse();
  const months = new Map<string, WEvent[]>();
  for (const e of next) months.set(e.date.slice(0, 7), [...(months.get(e.date.slice(0, 7)) ?? []), e]);
  return (
    <div className="stack" style={{ gap: 14 }}>
      <section className="card">
        {[...months.entries()].map(([k, evs]) => (
          <div key={k} className="evmonth">
            <div className="evmonth-h"><b>{MONTHS_NOM[+k.slice(5, 7) - 1]}</b><span>{k.slice(0, 4)}</span></div>
            <div className="evmonth-l">{evs.map((e) => <EventRow key={e.id} e={e} onOpen={onOpen} />)}</div>
          </div>
        ))}
      </section>
      <details className="card evpast">
        <summary><span className="h2">Zakończone</span><span className="pc-n">{past.length}</span><span className="xs muted">frekwencja i zapisy trafiły do bazy</span></summary>
        <div className="evmonth-l">{past.map((e) => <EventRow key={e.id} e={e} onOpen={onOpen} />)}</div>
      </details>
    </div>
  );
}

/** Wiersz wydarzenia: data, rodzaj, tytuł, miejsce, zapisani i zajętość. */
function EventRow({ e, onOpen, compact }: { e: WEvent; onOpen: (id: string) => void; compact?: boolean }) {
  const { people } = useStore();
  const t = EVENT_TYPES[e.type];
  const going = e.guests.filter((g) => g.status === "going");
  const n = e.attended ?? going.length;
  return (
    <button className={`evrow${compact ? " compact" : ""}${e.date < TODAY ? " past" : ""}`} onClick={() => onOpen(e.id)}>
      <span className="datebox sm" style={{ background: t.color, color: t.ink }}><b>{e.date.slice(8)}</b><span>{shortDate(e.date).split(" ")[1]}</span></span>
      <span className="mini-t">
        <b>{e.title}</b>
        <span>{t.label} · {e.city}{compact ? "" : `, ${kmBetween(CITIES[e.city] ?? PLANT, PLANT)} km od zakładu`}</span>
      </span>
      {!compact && <span className="faces">{going.slice(0, 4).map((g) => { const p = people.find((x) => x.id === g.person); return p ? <Avatar key={g.person} p={p} /> : null; })}</span>}
      <span className="evrow-n">
        <span className="xs"><b>{n}</b>{e.capacity && !e.attended ? ` / ${e.capacity}` : ""}{compact ? "" : e.attended ? " uczestników" : " zapisanych"}</span>
        {!compact && e.capacity && !e.attended ? <span className="capbar"><i style={{ width: `${Math.min(n / e.capacity, 1) * 100}%` }} /></span> : null}
      </span>
    </button>
  );
}

/* ---------- Szczegóły wydarzenia: mapa, goście, obecność, kod QR ---------- */

const ST: Record<Guest["status"], [string, string]> = { going: ["zapisany", "ok"], waiting: ["zaproszony", ""], declined: ["odmówił", "gap"] };

function EventDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const { events, people, setGuest, togglePresent, openProfile, say } = useStore();
  const e = events.find((x) => x.id === id);
  const qr = useQr();
  if (!e) return null;
  const t = EVENT_TYPES[e.type];
  const inList = new Set(e.guests.map((g) => g.person));
  const target = people.filter((p) => !inList.has(p.id) && (
    e.type === "region" ? p.km <= 50 : e.type === "autokar" ? p.km <= 50 && ["Łódź", "Kraków"].includes(UNIS[p.school]?.city ?? "")
      : e.type === "uczelnia" || e.type === "konkurs" ? UNIS[p.school]?.city === e.city : e.type === "szkola" ? p.school === "Liceum"
        : e.type === "praktyki" ? p.step === "projekt" : p.step === "pula"));
  const past = e.date < TODAY;
  const going = e.guests.filter((g) => g.status === "going").length;
  const where = e.city === "Trębaczew" ? "Cementownia Warta, Trębaczew" : `${e.city}, Polska`;

  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer wide" aria-label="Wydarzenie">
        <div className="drawer-h">
          <span className="datebox" style={{ background: t.color, color: t.ink }}><b>{e.date.slice(8)}</b><span>{shortDate(e.date).split(" ")[1]}</span></span>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
            <span className="eyebrow">{t.label} · {e.city}</span>
            <h2 className="title" style={{ fontSize: 21 }}>{e.title}</h2>
            <span className="sm muted">{shortDate(e.date, true)} · {kmBetween(CITIES[e.city] ?? PLANT, PLANT)} km od zakładu · {t.effect}</span>
            <a className="link" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`} target="_blank" rel="noreferrer">Pokaż w Mapach Google ↗</a>
          </div>
          <button className="x" onClick={onClose} aria-label="Zamknij">×</button>
        </div>
        <div className="drawer-b">
          {past && e.attended ? (
            <div className="box soft"><span className="sm">Wydarzenie zakończone: {e.attended} uczestników. Zapisy kodem QR trafiły do bazy razem z miejscowością.</span></div>
          ) : (
            <>
              <div className="evtop">
                <div className="stack" style={{ gap: 8, flex: 1 }}>
                  {e.capacity && (
                    <div className="stack" style={{ gap: 4 }}>
                      <span className="sm"><b>{going}</b> z {e.capacity} miejsc zajętych</span>
                      <span className="capbar"><i style={{ width: `${Math.min(going / e.capacity, 1) * 100}%`, background: t.color }} /></span>
                    </div>
                  )}
                  {e.gains.map((g) => <span key={g} className="sm check-li">{g}</span>)}
                </div>
                {qr && <div className="qr small"><img src={qr} alt="Kod QR do zapisu na wydarzenie" /><span className="xs muted">zapis na wydarzenie</span></div>}
              </div>
              <div className="row">
                <span className="eyebrow">Goście</span><span className="pc-n">{e.guests.length}</span><span className="spacer" />
                {target.length > 0 && <button className="btn small soft" onClick={() => { target.forEach((p) => setGuest(e.id, p.id, "waiting")); say(`Zaproszono ${target.length}: grupa docelowa`); }}>+ Zaproś grupę docelową ({target.length})</button>}
              </div>
              <div className="stack" style={{ gap: 6 }}>
                {e.guests.map((g) => {
                  const p = people.find((x) => x.id === g.person);
                  if (!p) return null;
                  return (
                    <div key={g.person} className={`grow${g.present ? " here" : ""}`}>
                      <button className="plain" onClick={() => openProfile(p.id)} aria-label={`Profil: ${p.name}`}><Avatar p={p} /></button>
                      <span className="mini-t"><b>{p.name}</b><span>{p.school} · {p.home}, {p.km} km</span></span>
                      {g.present ? <span className="chip lime">obecny ✓</span> : <span className={`chip ${ST[g.status][1]}`}>{ST[g.status][0]}</span>}
                      {g.status === "waiting" && !g.present && <button className="btn small ghost" onClick={() => setGuest(e.id, p.id, "going")}>Potwierdził</button>}
                      {g.status !== "declined" && <button className={`btn small${g.present ? " ghost" : ""}`} onClick={() => { togglePresent(e.id, p.id); if (!g.present) say(`${p.name}: obecność zapisana`); }}>{g.present ? "Cofnij" : "Obecny"}</button>}
                    </div>
                  );
                })}
              </div>
              {e.guests.length === 0 && <p className="sm muted">Nikt jeszcze się nie zapisał. Pokaż kod QR albo zaproś grupę docelową.</p>}
            </>
          )}
        </div>
      </aside>
    </>
  );
}

/* ---------- Nowe wydarzenie ---------- */

function EventForm({ init, onClose, onSaved }: { init: PlanInit; onClose: () => void; onSaved: (id: string) => void }) {
  const { addEvent, events, say } = useStore();
  const [f, setF] = useState({ title: init.title ?? "", type: init.type, city: init.city, date: init.date ?? "2027-03-15", capacity: 40 });
  const cities = CITIES[init.city] ? Object.keys(CITIES) : [init.city, ...Object.keys(CITIES)];
  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer" aria-label="Nowe wydarzenie">
        <div className="drawer-h">
          <div style={{ flex: 1 }}><span className="eyebrow">{init.signal ? "Nowe wydarzenie z sygnału asystenta" : "Nowe wydarzenie"}</span><h2 className="title" style={{ fontSize: 21 }}>{f.city}</h2></div>
          <button className="x" onClick={onClose} aria-label="Zamknij">×</button>
        </div>
        <form className="drawer-b" onSubmit={(e) => {
          e.preventDefault();
          addEvent({ title: f.title || `${EVENT_TYPES[f.type].label}: ${f.city}`, type: f.type, city: f.city, date: f.date, capacity: f.capacity, gains: [] });
          say("Wydarzenie zapisane. Kod QR jest gotowy.");
          setTimeout(() => { const last = [...events].pop(); if (last) onSaved(last.id); }, 0);
          onClose();
        }}>
          <label className="field">Tytuł<input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder={`${EVENT_TYPES[f.type].label}: ${f.city}`} /></label>
          <label className="field">Rodzaj<select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as EventType })}>{(Object.keys(EVENT_TYPES) as EventType[]).map((k) => <option key={k} value={k}>{EVENT_TYPES[k].label}</option>)}</select></label>
          <label className="field">Miasto<select value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })}>{cities.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="field">Data<input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
          <label className="field">Liczba miejsc<input type="number" value={f.capacity} onChange={(e) => setF({ ...f, capacity: +e.target.value })} /></label>
          <span className="xs muted">{EVENT_TYPES[f.type].effect}</span>
          <button className="btn">Zapisz wydarzenie</button>
        </form>
      </aside>
    </>
  );
}
