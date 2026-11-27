import Link from "next/link";
import { connection } from "next/server";
import { addEvent } from "../../actions";
import { EVENT_TYPES, MONTHS_NOM, PLACES, STAGES } from "@/lib/constants";
import { getEvents, getUniStats } from "@/lib/data";
import { addDays, dayMonth, plural, today } from "@/lib/format";
import { baseUrl } from "@/lib/url";
import MapView from "@/components/MapView";
import { Submit } from "@/components/ui";

export default async function Wydarzenia() {
  await connection();
  const all = getEvents();
  const t = today();
  // Zadanie z uczelnią trwa cały semestr, więc pokazujemy je jeszcze ok. 5 miesięcy po starcie.
  const next = all.filter((e) => e.date >= t || (e.type === "projekt" && e.date >= addDays(t, -150)));
  const past = all.filter((e) => !next.includes(e));
  const unis = getUniStats();
  const base = await baseUrl();
  const months = new Map<string, typeof next>();
  for (const e of next) {
    const k = e.date.slice(0, 7);
    months.set(k, [...(months.get(k) ?? []), e]);
  }

  return (
    <>
      <div className="head">
        <div>
          <span className="kicker">Tu spotykamy studentów</span>
          <h1 className="h1">Wydarzenia i uczelnie</h1>
          <span style={{ color: "var(--ink-2)" }}>Obecność, ocena opiekuna albo wskazanie koordynatora same przenoszą osobę na kolejny etap.</span>
        </div>
        <details className="add" style={{ position: "relative" }}>
          <summary className="btn">+ Dodaj wydarzenie</summary>
          <form action={addEvent} className="form pop right">
            <label className="wide">Tytuł *<input type="text" name="title" required /></label>
            <label>
              Rodzaj
              <select name="type" defaultValue="zaklad">
                {Object.entries(EVENT_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label} → etap {v.level}</option>)}
              </select>
            </label>
            <label>
              Uczelnia (dla zadań z uczelnią)
              <select name="uni_id" defaultValue="">
                <option value="">—</option>
                {unis.map((u) => <option key={u.id} value={u.id}>{u.short}</option>)}
              </select>
            </label>
            <label>
              Miejsce *
              <select name="place" defaultValue="Trębaczew">{Object.keys(PLACES).map((p) => <option key={p}>{p}</option>)}</select>
            </label>
            <label>Data *<input type="date" name="date" required defaultValue={t} /></label>
            <label>Godziny<input type="text" name="time" placeholder="10:00–14:00" /></label>
            <label>Liczba miejsc<input type="number" name="capacity" min={1} /></label>
            <label className="wide">Co zyskuje student (każdy punkt w nowej linii)<textarea name="gains" rows={3} /></label>
            <label className="wide">Dojazd (każdy kurs w nowej linii)<textarea name="transport" rows={2} /></label>
            <div className="form-actions"><Submit>Zapisz</Submit></div>
          </form>
        </details>
      </div>

      <div className="cols">
        <div className="col-main" style={{ gap: 20 }}>
          {[...months.entries()].map(([k, evs]) => (
            <section key={k} className="stack" style={{ gap: 8 }}>
              <span className="lbl">{MONTHS_NOM[Number(k.slice(5, 7)) - 1]} {k.slice(0, 4)}</span>
              {evs.map((e) => {
                const ty = EVENT_TYPES[e.type];
                const dm = dayMonth(e.date);
                const running = e.date < t;
                return (
                  <Link key={e.id} href={`/wydarzenia/${e.id}`} className="evcard">
                    <span className="datebox" style={{ background: ty.color, color: ty.on }}><b>{dm.day}</b><span>{dm.month}</span></span>
                    <span style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1, minWidth: 0 }}>
                      <span className="actions" style={{ gap: 6 }}>
                        <span className="chip" style={{ background: ty.tint, color: ty.ink }}>{ty.label}</span>
                        <span className="chip info">→ etap {ty.level}: {STAGES[ty.level - 1].name}</span>
                        {running && <span className="chip ok">trwa</span>}
                      </span>
                      <b style={{ fontSize: 16 }}>{e.title}</b>
                      <span className="small muted">{e.place}{e.time ? ` · ${e.time}` : ""}</span>
                    </span>
                    <span className="evcard-n">
                      <b>{e.going}{e.capacity ? `/${e.capacity}` : ""}</b>
                      <span className="xs muted">{e.present ? `${e.present} ${ty.present.toLowerCase()}` : "zapisanych"}</span>
                    </span>
                  </Link>
                );
              })}
            </section>
          ))}
          {past.length > 0 && (
            <details className="add">
              <summary className="link">Zakończone · {past.length}</summary>
              <div className="stack" style={{ marginTop: 8, gap: 6 }}>
                {past.map((e) => <Link key={e.id} href={`/wydarzenia/${e.id}`} className="small">{e.date} · {e.title} · obecni: {e.present}</Link>)}
              </div>
            </details>
          )}
        </div>

        <aside className="col-side">
          <section className="card" aria-label="Uczelnie partnerskie">
            <div className="card-h">
              <h2 className="h2">Uczelnie partnerskie</h2>
            </div>
            <p className="small" style={{ margin: 0, padding: "12px 20px 0", color: "var(--ink-2)", lineHeight: 1.5 }}>
              Pierwszy odsiew robi uczelnia. Koordynator prowadzi zadania z Warty i wskazuje najlepszych, a kadry dostają krótką listę.
            </p>
            {unis.map((u) => (
              <div key={u.id} className="row" style={{ flexDirection: "column", gap: 6 }}>
                <b>{u.name}</b>
                <span className="small muted">Koordynator: {u.coordinator}</span>
                <span className="actions" style={{ gap: 6 }}>
                  <span className="chip">{u.students} w programie</span>
                  <span className="chip">{u.tasks} {plural(u.tasks, "zadanie", "zadania", "zadań")}</span>
                  <span className="chip ok">{u.picks} {plural(u.picks, "wskazany", "wskazanych", "wskazanych")}</span>
                </span>
                <a className="small" href={`${base}/uczelnia/${u.token}`} target="_blank" rel="noreferrer" style={{ fontWeight: 700 }}>Otwórz panel koordynatora</a>
              </div>
            ))}
          </section>
          <section className="card" style={{ padding: 12 }} aria-label="Mapa">
            <MapView events={next} />
          </section>
        </aside>
      </div>
    </>
  );
}
