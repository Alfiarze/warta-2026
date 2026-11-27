import Link from "next/link";
import { connection } from "next/server";
import { addTodo, deleteTodo, toggleTodo } from "@/app/actions";
import { EVENT_TYPES, LEVELS } from "@/lib/constants";
import { getEvents, getFeed, getStudents, getTodos } from "@/lib/data";
import { ago, dayMonth, daysSince, longToday, shortDue, today } from "@/lib/format";
import { SignalDot } from "@/components/shared";
import { AutoCheckbox, Submit } from "@/components/ui";

export default async function Pulpit() {
  await connection();
  const students = getStudents();
  const todos = getTodos();
  const events = getEvents().filter((e) => e.date >= today()).slice(0, 3);
  const feed = getFeed(6);
  const open = todos.filter((t) => !t.done);
  const dueToday = open.filter((t) => t.due && daysSince(t.due) >= 0).length;

  const stageHint = (n: number) => {
    const at = students.filter((s) => s.level === n);
    const cold = at.filter((s) => s.status !== "Aktywny").length;
    if (n === 6) return at.length ? "pierwsze etaty w programie" : "pierwszy etat jeszcze przed nami";
    return cold ? `${cold} bez sygnału od 3 mies.` : at.length ? "wszyscy aktywni" : "nikogo na tym etapie";
  };

  return (
    <>
      <div className="head">
        <div>
          <span className="kicker">{longToday()}</span>
          <h1 className="h1">Dzień dobry, Dominiko</h1>
          <span style={{ color: "var(--ink-2)" }}>
            {dueToday} {dueToday === 1 ? "zadanie" : "zadań"} na dziś, {open.length} otwartych i {events.length} najbliższe wydarzenia.
          </span>
        </div>
        <div className="actions">
          <Link className="btn2" href="/studenci?nowy=1">+ Dodaj studenta</Link>
          <Link className="btn" href="/wydarzenia">Wydarzenia</Link>
        </div>
      </div>

      <section aria-label="Ścieżka programu" className="stack">
        <div className="head" style={{ alignItems: "baseline" }}>
          <h2 className="h2">Ścieżka programu „Powrót do Warty”</h2>
          <Link href="/sciezka" style={{ fontSize: 14, fontWeight: 600 }}>Otwórz tablicę ścieżki</Link>
        </div>
        <div className="stages">
          {LEVELS.map((l) => (
            <Link key={l.n} href="/sciezka" className={`stage${l.n === 6 ? " goal" : ""}`}>
              <span className="lbl">{l.step}</span>
              <span style={{ fontSize: 15, fontWeight: 700 }}>{l.name}</span>
              <span className="big" style={{ fontSize: 34 }}>{students.filter((s) => s.level === l.n).length}</span>
              <span className="small" style={{ color: "var(--ink-2)" }}>{stageHint(l.n)}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="cols">
        <div className="col-main">
          <section className="card" aria-label="Do zrobienia">
            <div className="card-h">
              <h2 className="h2">Do zrobienia</h2>
              <span className="small muted">{todos.length - open.length} z {todos.length} zrobione</span>
            </div>
            {todos.map((t) => {
              const urgent = !t.done && t.due && daysSince(t.due) >= 0;
              return (
                <div className="row" key={t.id}>
                  <form action={toggleTodo} className="inline">
                    <input type="hidden" name="id" value={t.id} />
                    <AutoCheckbox id={`t${t.id}`} checked={!!t.done} label={t.title} />
                  </form>
                  <div style={{ display: "flex", flexDirection: "column", gap: 3, flex: 1, minWidth: 0 }}>
                    <label htmlFor={`t${t.id}`} style={{ fontSize: 15, fontWeight: 600, cursor: "pointer", color: t.done ? "var(--ink-3)" : "var(--ink)", textDecoration: t.done ? "line-through" : "none" }}>
                      {t.title}
                    </label>
                    {t.why && <span className="small muted">{t.why}</span>}
                  </div>
                  {t.due && <span className={`chip ${urgent ? "warn" : ""}`}>{shortDue(t.due)}</span>}
                  {t.href && <Link className="btn2 sm" href={t.href}>Otwórz</Link>}
                  <form action={deleteTodo} className="inline">
                    <input type="hidden" name="id" value={t.id} />
                    <button className="x" aria-label={`Usuń zadanie: ${t.title}`}>×</button>
                  </form>
                </div>
              );
            })}
            <details className="add" style={{ padding: "14px 20px" }}>
              <summary className="link">+ Dodaj zadanie</summary>
              <form action={addTodo} className="form flat" style={{ marginTop: 12 }}>
                <label className="wide">
                  Co zrobić *
                  <input type="text" name="title" required />
                </label>
                <label>
                  Dlaczego
                  <input type="text" name="why" />
                </label>
                <label>
                  Termin
                  <input type="date" name="due" defaultValue={today()} />
                </label>
                <label>
                  Dotyczy studenta
                  <select name="student_id" defaultValue="">
                    <option value="">— nikogo —</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </label>
                <div className="form-actions"><Submit>Dodaj</Submit></div>
              </form>
            </details>
          </section>

          <section className="card" aria-label="Najbliższe wydarzenia">
            <div className="card-h">
              <h2 className="h2">Najbliższe wydarzenia</h2>
              <Link href="/wydarzenia" style={{ fontSize: 14, fontWeight: 600 }}>Mapa wydarzeń</Link>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              {events.map((e) => {
                const t = EVENT_TYPES[e.type];
                const dm = dayMonth(e.date);
                return (
                  <Link key={e.id} href={`/wydarzenia/${e.id}`} style={{ display: "flex", gap: 14, padding: "18px 20px", textDecoration: "none", borderRight: "1px solid var(--line-2)" }}>
                    <span className="datebox" style={{ width: 52, height: 56, background: t.color, color: t.on }}>
                      <b style={{ fontSize: 20 }}>{dm.day}</b>
                      <span style={{ fontSize: 11 }}>{dm.month}</span>
                    </span>
                    <span style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)", lineHeight: 1.35 }}>{e.title}</span>
                      <span className="small muted">{e.place}</span>
                      <span className="small" style={{ fontWeight: 600, color: "var(--green-ink)" }}>
                        {e.capacity ? `${e.going} z ${e.capacity} zapisanych` : `${e.going} zapisanych`}
                      </span>
                    </span>
                  </Link>
                );
              })}
              {events.length === 0 && <p className="empty" style={{ margin: 20 }}>Brak zaplanowanych wydarzeń.</p>}
            </div>
          </section>
        </div>

        <div className="col-side">
          <section className="dark" aria-label="Luka pokoleniowa">
            <span className="lbl">Dlaczego teraz</span>
            <span style={{ fontFamily: "var(--serif)", fontSize: 22, fontWeight: 900, lineHeight: 1.3 }}>
              Za 4–6 lat odejścia na emeryturę wzrosną z ok. 30 do ok. 60 rocznie.
            </span>
            <p>Dzisiejsi studenci pierwszego roku skończą studia właśnie wtedy. Każdy z nich powinien znać Wartę wcześniej.</p>
            <Link href="/raporty" style={{ fontSize: 14, fontWeight: 700, color: "var(--green)" }}>Zobacz prognozę luki</Link>
          </section>

          <section className="card" aria-label="Ostatnie sygnały">
            <div className="card-h">
              <h2 className="h2">Ostatnie sygnały</h2>
              <Link href="/studenci" style={{ fontSize: 14, fontWeight: 600 }}>Wszystkie</Link>
            </div>
            {feed.map((f) => (
              <div key={f.id} className="row" style={{ padding: "12px 20px", gap: 12 }}>
                <SignalDot type={f.type} />
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <span style={{ fontSize: 14, lineHeight: 1.4 }}>
                    <Link href={`/studenci/${f.student_id}`} style={{ fontWeight: 700, textDecoration: "none" }}>{f.name}</Link>{" "}
                    {f.title.charAt(0).toLowerCase() + f.title.slice(1)}
                  </span>
                  <span className="xs muted">{ago(f.date)}</span>
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>
    </>
  );
}
