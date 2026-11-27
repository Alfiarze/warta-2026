"use client";

import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { CITIES, EVENT_TYPES, MONTHS_NOM, PLANT, TODAY, UNIS, kmBetween, shortDate, type EventType, type Guest, type Person, type WEvent } from "@/lib/mock";
import { useStore } from "@/lib/store";
import PolandMap from "./PolandMap";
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
  const [tab, setTab] = useState<"mapa" | "lista">("mapa");
  const [form, setForm] = useState<{ city: string; type: EventType } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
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
            <button className={tab === "mapa" ? "on" : undefined} onClick={() => setTab("mapa")}>Planowanie wyjazdów</button>
            <button className={tab === "lista" ? "on" : undefined} onClick={() => setTab("lista")}>Wydarzenia</button>
          </div>
          <button className="btn" onClick={() => setForm({ city: "Wieluń", type: "region" })}>+ Zaplanuj wydarzenie</button>
        </div>
      </div>
      {tab === "mapa" ? <Planning onPlan={(city, type) => setForm({ city, type })} onOpen={(id) => setOpen(id)} /> : <List onOpen={setOpen} />}
      {form && <EventForm init={form} onClose={() => setForm(null)} onSaved={(id) => { setForm(null); setTab("lista"); setOpen(id); }} />}
      {open && <EventDrawer id={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/* ---------- Planowanie wyjazdów: mapa Polski z warstwami ---------- */

function Planning({ onPlan, onOpen }: { onPlan: (city: string, type: EventType) => void; onOpen: (id: string) => void }) {
  const { people, events, openProfile } = useStore();
  const [layer, setLayer] = useState<Layer>("studia");
  const [sel, setSel] = useState<string | null>(null);
  const [zoom, setZoom] = useState(false);
  const [qr, setQr] = useState("");
  useEffect(() => {
    const base = window.location.href.split("#")[0];
    QRCode.toDataURL(base.startsWith("http") ? `${base}#/zapis` : "https://example.com/zapis", { margin: 1, width: 260, color: { dark: "#04243e", light: "#ffffff" } }).then(setQr);
  }, []);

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
  const top = new Set([...shown].sort((a, b) => value(b) - value(a)).slice(0, 8).map((r) => r.name));
  const cur = rows.find((r) => r.name === sel);
  const near = (r: Row) => rows.filter((o) => o !== r && kmBetween(o, r) <= 70).map((o) => `${o.name} (${kmBetween(o, r)} km)`).slice(0, 3);

  return (
    <>
      <div className="row">
        {(Object.keys(LAYERS) as Layer[]).map((k) => (
          <button key={k} className={`pill${k === layer ? " on" : ""}`} onClick={() => setLayer(k)} aria-pressed={k === layer}>
            <i style={{ background: LAYERS[k].color }} />{LAYERS[k].label}
          </button>
        ))}
        <span className="sm muted">{LAYERS[layer].hint}</span>
        <span className="spacer" />
        <div className="seg" role="group" aria-label="Zakres mapy">
          <button className={!zoom ? "on" : undefined} onClick={() => setZoom(false)}>Polska</button>
          <button className={zoom ? "on" : undefined} onClick={() => setZoom(true)}>Region</button>
        </div>
      </div>

      <div className="split">
        <section className="card pad">
          <PolandMap zoom={zoom} label={`Mapa Polski, warstwa: ${LAYERS[layer].label}`} onPick={setSel}
            markers={shown.map((r) => ({ key: r.name, lat: r.lat, lon: r.lon, r: 5 + 4 * Math.sqrt(value(r)), color: LAYERS[layer].color,
              label: top.has(r.name) || r.name === sel ? `${r.name} ${value(r)}` : undefined, title: `${r.name}: ${value(r)}`, on: r.name === sel }))} />
          <p className="xs muted" style={{ margin: "8px 0 0" }}>Wielkość koła to liczba osób lub sygnałów. Kliknij miasto, żeby zobaczyć, kogo tam mamy. Zielony okrąg: 50 km od zakładu.</p>
        </section>

        <aside className="stack" style={{ gap: 14 }}>
          {cur ? (
            <section className="card">
              <div className="card-h">
                <div><h2 className="h2">{cur.name}</h2><span className="sm muted">{cur.km} km od zakładu{cur.unis.length ? ` · ${cur.unis.join(", ")}` : ""}</span></div>
                <button className="x" onClick={() => setSel(null)} aria-label="Zamknij">×</button>
              </div>
              <div className="pad stack">
                <span className={`chip ${cur.todo.kind === "ok" ? "ok" : cur.todo.kind === "go" ? "warn" : "info"}`} style={{ whiteSpace: "normal", height: "auto", padding: "6px 10px" }}>{cur.todo.text}</span>
                <span className="sm muted">Ostatnio: {cur.last ? `${cur.last.title}, ${shortDate(cur.last.date, true)}` : "jeszcze nas tu nie było"}</span>
                {near(cur).length > 0 && <span className="sm muted">Przy okazji: {near(cur).join(", ")}</span>}
                {cur.next ? <button className="btn ghost small" onClick={() => onOpen(cur.next!.id)}>Otwórz wydarzenie</button>
                  : <button className="btn small" onClick={() => onPlan(cur.name, cur.todo.type ?? "region")}>Zaplanuj tu wydarzenie</button>}
              </div>
              {[...new Map([...cur.studying, ...cur.from].map((p) => [p.id, p])).values()].map((p) => (
                <button key={p.id} className="row plain cityp" onClick={() => openProfile(p.id)}>
                  <Avatar p={p} />
                  <span style={{ flex: 1, minWidth: 0 }}><b className="sm">{p.name}</b><br />
                    <span className="xs muted">{[cur.studying.includes(p) && `studiuje: ${p.school}`, cur.from.includes(p) && "pochodzi stąd"].filter(Boolean).join(" · ")}</span></span>
                  <StepChip step={p.step} />
                </button>
              ))}
            </section>
          ) : (
            <section className="card pad stack dark-card">
              <span className="eyebrow">Jak planować</span>
              <p className="sm" style={{ margin: 0 }}>W roku akademickim jedź tam, gdzie studiują (prelekcja, targi, konkurs). W święta i wakacje rób spotkania tam, skąd pochodzą. Uczelnia bez kontaktów to nowe źródło kandydatów.</p>
            </section>
          )}
          <section className="card pad stack" style={{ alignItems: "center", textAlign: "center" }}>
            <span className="eyebrow">Ogólny kod do zapisu</span>
            {qr && <div className="qr"><img src={qr} alt="Kod QR do zapisu" /></div>}
            <span className="xs muted">Na plakat, ulotkę i stoisko. Każdy zapis trafia na tę mapę z miejscowością rodzinną i uczelnią.</span>
          </section>
        </aside>
      </div>

      <section className="card" style={{ overflowX: "auto" }}>
        <div className="card-h"><h2 className="h2">Gdzie jechać: miasta według potencjału</h2><span className="sm muted">studiujący ×3, pochodzący ×2, sygnały, uczelnie bez kontaktów</span></div>
        <table className="people" style={{ minWidth: 900 }}>
          <thead><tr><th>Miasto</th><th>Studiują</th><th>Pochodzą</th><th>Sygnały 12 mies.</th><th>Uczelnie</th><th>Co zrobić</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="p" onClick={() => setSel(r.name)}>
                <td><b>{r.name}</b><br /><span className="xs muted">{r.km} km{r.last ? ` · byliśmy ${shortDate(r.last.date, true)}` : ""}</span></td>
                <td>{r.studying.length || "–"}</td><td>{r.from.length || "–"}</td><td>{r.sig12 || "–"}</td><td>{r.unis.join(", ") || "–"}</td>
                <td className="sm" style={{ maxWidth: 320 }}>{r.todo.text}{near(r).length > 0 && <><br /><span className="xs muted">Przy okazji: {near(r).join(", ")}</span></>}</td>
                <td onClick={(e) => e.stopPropagation()}>{r.next ? <button className="btn small ghost" onClick={() => onOpen(r.next!.id)}>Wydarzenie</button> : <button className="btn small" onClick={() => onPlan(r.name, r.todo.type ?? "region")}>Zaplanuj</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

/* ---------- Lista wydarzeń ---------- */

function List({ onOpen }: { onOpen: (id: string) => void }) {
  const { events } = useStore();
  const next = events.filter((e) => e.date >= TODAY);
  const past = events.filter((e) => e.date < TODAY);
  const months = new Map<string, WEvent[]>();
  for (const e of next) months.set(e.date.slice(0, 7), [...(months.get(e.date.slice(0, 7)) ?? []), e]);
  return (
    <div className="stack" style={{ gap: 18 }}>
      {[...months.entries()].map(([k, evs]) => (
        <section key={k} className="stack" style={{ gap: 8 }}>
          <span className="eyebrow">{MONTHS_NOM[+k.slice(5, 7) - 1]} {k.slice(0, 4)}</span>
          {evs.map((e) => <EventCard key={e.id} e={e} onOpen={onOpen} />)}
        </section>
      ))}
      <details>
        <summary className="link">Zakończone · {past.length}</summary>
        <div className="stack" style={{ marginTop: 10, gap: 8 }}>{past.map((e) => <EventCard key={e.id} e={e} onOpen={onOpen} />)}</div>
      </details>
    </div>
  );
}

function EventCard({ e, onOpen }: { e: WEvent; onOpen: (id: string) => void }) {
  const t = EVENT_TYPES[e.type];
  const going = e.guests.filter((g) => g.status === "going").length;
  const [, m, d] = e.date.split("-");
  return (
    <button className="card evcard" onClick={() => onOpen(e.id)}>
      <span className="datebox" style={{ background: t.color, color: t.ink }}><b>{d}</b><span>{shortDate(e.date).split(" ")[1]}</span></span>
      <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4, textAlign: "left" }}>
        <span className="row" style={{ gap: 6 }}><span className="chip">{t.label}</span><span className="chip info">{t.effect}</span></span>
        <b>{e.title}</b>
        <span className="sm muted">{e.city} · {kmBetween(CITIES[e.city] ?? PLANT, PLANT)} km od zakładu{m ? "" : ""}</span>
      </span>
      <span className="evcard-n"><b>{e.attended ?? going}{e.capacity && !e.attended ? `/${e.capacity}` : ""}</b><span className="xs muted">{e.attended ? "uczestników" : "zapisanych"}</span></span>
    </button>
  );
}

/* ---------- Szczegóły wydarzenia: goście, obecność, kod QR ---------- */

const ST: Record<Guest["status"], [string, string]> = { going: ["zapisany", "ok"], waiting: ["zaproszony", ""], declined: ["odmówił", "gap"] };

function EventDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const { events, people, setGuest, togglePresent, openProfile, say } = useStore();
  const e = events.find((x) => x.id === id);
  const [qr, setQr] = useState("");
  useEffect(() => {
    const base = window.location.href.split("#")[0];
    QRCode.toDataURL(base.startsWith("http") ? `${base}#/zapis` : "https://example.com/zapis", { margin: 1, width: 240, color: { dark: "#04243e", light: "#ffffff" } }).then(setQr);
  }, [id]);
  if (!e) return null;
  const t = EVENT_TYPES[e.type];
  const inList = new Set(e.guests.map((g) => g.person));
  const target = people.filter((p) => !inList.has(p.id) && (
    e.type === "region" ? p.km <= 50 : e.type === "autokar" ? p.km <= 50 && ["Łódź", "Kraków"].includes(UNIS[p.school]?.city ?? "")
      : e.type === "uczelnia" || e.type === "konkurs" ? UNIS[p.school]?.city === e.city : e.type === "szkola" ? p.school === "Liceum"
        : e.type === "praktyki" ? p.step === "projekt" : p.step === "pula"));
  const past = e.date < TODAY;

  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer wide" aria-label="Wydarzenie">
        <div className="drawer-h">
          <span className="datebox" style={{ background: t.color, color: t.ink }}><b>{e.date.slice(8)}</b><span>{shortDate(e.date).split(" ")[1]}</span></span>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
            <span className="eyebrow">{t.label} · {e.city}</span>
            <h2 className="title" style={{ fontSize: 21 }}>{e.title}</h2>
            <span className="sm muted">{shortDate(e.date, true)} · {t.effect}</span>
          </div>
          <button className="x" onClick={onClose} aria-label="Zamknij">×</button>
        </div>
        <div className="drawer-b">
          {past && e.attended ? (
            <div className="box soft"><span className="sm">Wydarzenie zakończone: {e.attended} uczestników. Zapisy kodem QR trafiły do bazy razem z miejscowością.</span></div>
          ) : (
            <>
              <div className="evtop">
                <div className="stack" style={{ gap: 6, flex: 1 }}>
                  {e.gains.map((g) => <span key={g} className="sm check-li">{g}</span>)}
                  {e.capacity && <span className="sm muted">{e.guests.filter((g) => g.status === "going").length} z {e.capacity} miejsc zajętych</span>}
                </div>
                {qr && <div className="qr small"><img src={qr} alt="Kod QR do zapisu na wydarzenie" /><span className="xs muted">zapis na wydarzenie</span></div>}
              </div>
              <div className="row">
                <span className="eyebrow">Goście · {e.guests.length}</span><span className="spacer" />
                {target.length > 0 && <button className="btn small" onClick={() => { target.forEach((p) => setGuest(e.id, p.id, "waiting")); say(`Zaproszono ${target.length}: grupa docelowa`); }}>Zaproś grupę docelową ({target.length})</button>}
              </div>
              {e.guests.map((g) => {
                const p = people.find((x) => x.id === g.person);
                if (!p) return null;
                return (
                  <div key={g.person} className="guest">
                    <button className="plain" onClick={() => openProfile(p.id)}><Avatar p={p} /></button>
                    <div className="cand-n"><b>{p.name}</b><span className="xs muted">{p.school} · {p.home}, {p.km} km</span></div>
                    {g.present ? <span className="chip lime">obecny ✓</span> : <span className={`chip ${ST[g.status][1]}`}>{ST[g.status][0]}</span>}
                    {g.status === "waiting" && !g.present && <button className="btn small ghost" onClick={() => setGuest(e.id, p.id, "going")}>Potwierdził</button>}
                    {g.status !== "declined" && <button className={`btn small${g.present ? " ghost" : ""}`} onClick={() => { togglePresent(e.id, p.id); if (!g.present) say(`${p.name}: obecność zapisana`); }}>{g.present ? "Cofnij" : "Obecny"}</button>}
                  </div>
                );
              })}
              {e.guests.length === 0 && <p className="sm muted">Nikt jeszcze się nie zapisał. Pokaż kod QR albo zaproś grupę docelową.</p>}
            </>
          )}
        </div>
      </aside>
    </>
  );
}

/* ---------- Nowe wydarzenie ---------- */

function EventForm({ init, onClose, onSaved }: { init: { city: string; type: EventType }; onClose: () => void; onSaved: (id: string) => void }) {
  const { addEvent, events, say } = useStore();
  const [f, setF] = useState({ title: "", type: init.type, city: init.city, date: "2027-03-15", capacity: 40 });
  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer" aria-label="Nowe wydarzenie">
        <div className="drawer-h">
          <div style={{ flex: 1 }}><span className="eyebrow">Nowe wydarzenie</span><h2 className="title" style={{ fontSize: 21 }}>{f.city}</h2></div>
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
          <label className="field">Miasto<select value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })}>{Object.keys(CITIES).map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="field">Data<input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
          <label className="field">Liczba miejsc<input type="number" value={f.capacity} onChange={(e) => setF({ ...f, capacity: +e.target.value })} /></label>
          <span className="xs muted">{EVENT_TYPES[f.type].effect}</span>
          <button className="btn">Zapisz wydarzenie</button>
        </form>
      </aside>
    </>
  );
}
