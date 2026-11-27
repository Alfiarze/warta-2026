import Link from "next/link";
import { connection } from "next/server";
import { addEvent } from "../actions";
import { EVENT_TYPES, PLACES } from "@/lib/constants";
import { getEvents } from "@/lib/data";
import { dayMonth, longDate, today } from "@/lib/format";
import { Submit } from "@/components/ui";

export default async function Wydarzenia({ searchParams }: { searchParams: Promise<{ t?: string; e?: string }> }) {
  await connection();
  const { t: filter = "all", e: selId } = await searchParams;
  const all = getEvents();
  const nums = new Map(all.map((e, i) => [e.id, i + 1]));
  const visible = all.filter((e) => filter === "all" || e.type === filter);
  const cur = visible.find((e) => String(e.id) === selId) ?? visible.find((e) => e.date >= today()) ?? visible[0];
  const counts: Record<string, number> = { all: all.length };
  all.forEach((e) => (counts[e.type] = (counts[e.type] ?? 0) + 1));
  const q = (p: { t?: string; e?: number }) => {
    const u = new URLSearchParams();
    const t = p.t ?? filter;
    if (t !== "all") u.set("t", t);
    if (p.e) u.set("e", String(p.e));
    const s = u.toString();
    return `/wydarzenia${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <div className="head">
        <div>
          <span className="kicker">Program „Powrót do Warty”</span>
          <h1 className="h1">Sygnały i wydarzenia</h1>
          <span style={{ color: "var(--ink-2)" }}>Tu spotykamy studentów. Każda obecność trafia do Indeksu jako sygnał.</span>
        </div>
      </div>

      <details className="add">
        <summary className="btn" style={{ width: "fit-content" }}>+ Dodaj wydarzenie</summary>
        <form action={addEvent} className="form" style={{ marginTop: 12 }}>
          <label className="wide">Tytuł *<input type="text" name="title" required /></label>
          <label>
            Rodzaj
            <select name="type" defaultValue="zaklad">
              {Object.entries(EVENT_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
          <label>
            Miejsce *
            <select name="place" defaultValue="Trębaczew">
              {Object.keys(PLACES).map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          <label>Data *<input type="date" name="date" required defaultValue={today()} /></label>
          <label>Godziny<input type="text" name="time" placeholder="10:00–14:00" /></label>
          <label>Liczba miejsc<input type="number" name="capacity" min={0} /></label>
          <label>Sygnał do Indeksu<input type="text" name="signal" placeholder="np. Obecność → poziom 2" /></label>
          <label className="wide">Co zyskuje student (każdy punkt w nowej linii)<textarea name="gains" rows={3} /></label>
          <label className="wide">Kogo warto zaprosić<input type="text" name="invite" /></label>
          <label className="wide">Program dnia (np. „10:00 Powitanie”, każdy punkt w nowej linii)<textarea name="agenda" rows={3} /></label>
          <label className="wide">Dojazd (każdy kurs w nowej linii)<textarea name="transport" rows={2} /></label>
          <div className="form-actions"><Submit>Zapisz wydarzenie</Submit></div>
        </form>
      </details>

      <div className="pills">
        {[["all", "Wszystkie"], ...Object.entries(EVENT_TYPES).map(([k, v]) => [k, v.label])].map(([k, label]) => (
          <Link key={k} href={q({ t: k })} className={`pill${filter === k ? " on" : ""}`} aria-pressed={filter === k}>
            {k !== "all" && <span style={{ width: 10, height: 10, borderRadius: "50%", background: EVENT_TYPES[k].color, boxShadow: "0 0 0 2px #fff" }} aria-hidden="true" />}
            {label} · {counts[k] ?? 0}
          </Link>
        ))}
      </div>

      <div className="cols">
        <section className="card" aria-label="Mapa wydarzeń" style={{ flex: "999 1 680px", minWidth: 0, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ overflowX: "auto" }}>
            <div className="map">
              <svg width="640" height="720" viewBox="0 0 640 720" role="img" aria-label="Mapa poglądowa: Cementownia Warta w Trębaczewie, strefa 50 km i miejsca wydarzeń">
                <rect width="640" height="720" fill="#F3F3F4" />
                <path d="M300 480 C285 440 268 400 252 350 C240 318 228 290 214 250 C200 210 196 175 178 135 C160 95 128 60 96 0" fill="none" stroke="#9fbbd9" strokeWidth="5" strokeLinecap="round" />
                <text x="160" y="96" fontSize="12" fill="#175EA4" fontStyle="italic">Warta</text>
                <ellipse cx="236" cy="308" rx="199" ry="152" fill="#82C63F" fillOpacity="0.16" stroke="#3f7a12" strokeWidth="1.5" strokeDasharray="6 6" />
                <text x="80" y="452" fontSize="13" fill="#2e5a0c" fontWeight="700">50 km: strefa „Powrotu do Warty”</text>
                <path d="M393 94 L236 308" fill="none" stroke="#175EA4" strokeWidth="2" strokeDasharray="3 7" strokeLinecap="round" />
                <path d="M527 670 L236 308" fill="none" stroke="#175EA4" strokeWidth="2" strokeDasharray="3 7" strokeLinecap="round" />
                <text x="306" y="236" fontSize="12" fill="#175EA4" transform="rotate(-54 306 236)">autokar na dzień otwarty</text>
                <g fill="#8c8f94" fontSize="12">
                  <circle cx="365" cy="226" r="3" /><text x="372" y="230">Bełchatów</text>
                  <circle cx="270" cy="602" r="3" /><text x="277" y="606">Katowice</text>
                </g>
              </svg>
              {visible.map((e, i) => {
                const p = PLACES[e.place] ?? PLACES["Trębaczew"];
                const t = EVENT_TYPES[e.type];
                const left = p.x > 470;
                const same = visible.slice(0, i).filter((o) => o.place === e.place).length;
                const y = p.y + same * 34;
                const on = e.id === cur?.id;
                return (
                  <Link key={e.id} href={q({ e: e.id })} scroll={false} aria-label={`${e.title}, ${e.place}, ${longDate(e.date)}`}
                    className={`pin${left ? " left" : ""}${on ? " on" : ""}`}
                    style={{ top: y - 15, ...(left ? { right: 640 - p.x - 15 } : { left: p.x - 15 }), color: t.color }}>
                    <span className="marker" style={{ background: t.color, color: t.on }}>{nums.get(e.id)}</span>
                    <span className="tag" style={on ? { outline: `2px solid ${t.color}` } : undefined}>{e.place}</span>
                  </Link>
                );
              })}
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "16px 24px", fontSize: 13, color: "var(--ink-2)" }}>
            {Object.values(EVENT_TYPES).map((t) => (
              <span key={t.label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 12, height: 12, borderRadius: "50%", background: t.color }} aria-hidden="true" />{t.label}
              </span>
            ))}
          </div>
        </section>

        <div style={{ flex: "1 1 400px", minWidth: 0, display: "flex", flexDirection: "column", gap: 16 }}>
          {cur && (() => {
            const t = EVENT_TYPES[cur.type];
            const dm = dayMonth(cur.date);
            return (
              <article className="card pad" aria-label="Wybrane wydarzenie" style={{ display: "flex", flexDirection: "column", gap: 16, padding: 24 }}>
                <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                  <div className="datebox" style={{ background: t.tint, color: t.ink }}><b>{dm.day}</b><span>{dm.month}</span></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1 }}>
                    <span className="chip" style={{ alignSelf: "flex-start", background: t.tint, color: t.ink }}>{t.label}</span>
                    <h2 className="h2" style={{ lineHeight: 1.3 }}>{cur.title}</h2>
                    <span style={{ fontSize: 14, color: "var(--ink-2)" }}>{cur.place} · {PLACES[cur.place]?.dist} · {longDate(cur.date)}</span>
                  </div>
                </div>
                {cur.gains && (
                  <div className="stack" style={{ gap: 6 }}>
                    <span className="lbl">Co zyskuje student</span>
                    {cur.gains.split("\n").filter(Boolean).map((g) => (
                      <span key={g} style={{ display: "flex", gap: 8, fontSize: 14, lineHeight: 1.45 }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3f7a12" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none", marginTop: 2 }}><path d="M5 12l5 5L20 7" /></svg>
                        {g}
                      </span>
                    ))}
                  </div>
                )}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
                  <div style={{ background: "var(--info-bg)", padding: "12px 14px", display: "flex", flexDirection: "column", gap: 4 }}>
                    <span className="lbl">Sygnał do Indeksu</span><span style={{ fontSize: 14 }}>{cur.signal || "–"}</span>
                  </div>
                  <div style={{ background: "var(--info-bg)", padding: "12px 14px", display: "flex", flexDirection: "column", gap: 4 }}>
                    <span className="lbl">Zapisani</span><span style={{ fontSize: 14 }}>{cur.capacity ? `${cur.going} z ${cur.capacity} miejsc` : `${cur.going} osób`}</span>
                  </div>
                </div>
                {cur.invite && (
                  <div className="stack" style={{ gap: 6 }}>
                    <span className="lbl">Warto zaprosić z Indeksu</span>
                    <span style={{ fontSize: 14, lineHeight: 1.45, color: "var(--ink-2)" }}>{cur.invite}</span>
                  </div>
                )}
                <div><Link className="btn" href={`/wydarzenia/${cur.id}`}>Lista gości i obecność</Link></div>
              </article>
            );
          })()}

          <section className="card" aria-label="Wydarzenia" style={{ padding: "8px 0" }}>
            <h3 className="lbl" style={{ margin: 0, padding: "12px 20px 8px" }}>Wydarzenia · {visible.length}</h3>
            {visible.map((e) => {
              const t = EVENT_TYPES[e.type];
              return (
                <Link key={e.id} href={q({ e: e.id })} scroll={false} className={`evrow${e.id === cur?.id ? " on" : ""}`}>
                  <span className="marker" style={{ width: 28, height: 28, background: t.color, color: t.on }}>{nums.get(e.id)}</span>
                  <span style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1 }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{e.title}</span>
                    <span className="small muted">{longDate(e.date)} · {e.place}{e.date < today() ? " · zakończone" : ""}</span>
                  </span>
                </Link>
              );
            })}
            {visible.length === 0 && <p className="empty" style={{ margin: "0 20px 12px" }}>Brak wydarzeń.</p>}
          </section>
        </div>
      </div>
    </>
  );
}
