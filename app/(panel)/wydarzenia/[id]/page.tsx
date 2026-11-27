import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { addGuest, deleteEvent, deleteGuest, inviteTarget, setGuestStatus, togglePresent } from "../../../actions";
import { EVENT_TYPES, STAGES } from "@/lib/constants";
import { getEvent, getGuests, getStudents, getUnis } from "@/lib/data";
import { dayMonth, longDate, today } from "@/lib/format";
import { baseUrl } from "@/lib/url";
import { StageChip, StayChip } from "@/components/bits";
import Qr from "@/components/Qr";
import { ConfirmButton, Submit } from "@/components/ui";

const ST: Record<string, [string, string]> = { going: ["zapisany", "ok"], waiting: ["zaproszony", ""], declined: ["odmówił", "warn"] };
const ORDER: Record<string, number> = { going: 0, waiting: 1, declined: 2 };

export default async function Wydarzenie({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const e = getEvent(Number(id));
  if (!e) notFound();
  const t = EVENT_TYPES[e.type];
  const guests = getGuests(e.id).sort((a, b) => b.present - a.present || ORDER[a.status] - ORDER[b.status]);
  const inList = new Set(guests.map((g) => g.student_id));
  const students = getStudents();
  const target = students.filter((s) => !inList.has(s.id) && (e.type === "region" ? (s.km ?? 999) <= 50 && s.level < 6 : t.level === 1 ? s.level === 1 : s.level === t.level - 1));
  const uni = e.uni_id ? getUnis().find((u) => u.id === e.uni_id) : undefined;
  const base = await baseUrl();
  const url = `${base}/zapis?e=${e.id}`;
  const dm = dayMonth(e.date);
  const started = e.date <= today();

  return (
    <>
      <nav aria-label="Ścieżka nawigacji" className="crumbs"><Link href="/wydarzenia">Wydarzenia</Link> / {e.title}</nav>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
        <div className="datebox" style={{ width: 76, height: 82, background: t.color, color: t.on }}><b style={{ fontSize: 30 }}>{dm.day}</b><span style={{ fontSize: 13 }}>{dm.month}</span></div>
        <div style={{ flex: 1, minWidth: 280, display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="actions" style={{ gap: 6 }}>
            <span className="chip" style={{ background: t.tint, color: t.ink }}>{t.label}</span>
            <span className="chip info">{t.present} → etap {t.level}: {STAGES[t.level - 1].name}</span>
          </span>
          <h1 className="h1" style={{ fontSize: 30 }}>{e.title}</h1>
          <span style={{ color: "var(--ink-2)" }}>{longDate(e.date)}{e.time ? `, ${e.time}` : ""} · {e.place}</span>
        </div>
        <div className="actions">
          {target.length > 0 && (
            <form action={inviteTarget} className="inline">
              <input type="hidden" name="event_id" value={e.id} />
              <Submit>Zaproś grupę docelową ({target.length})</Submit>
            </form>
          )}
          <form action={deleteEvent} className="inline">
            <input type="hidden" name="id" value={e.id} />
            <ConfirmButton className="btn2" message="Usunąć wydarzenie razem z listą gości?">Usuń</ConfirmButton>
          </form>
        </div>
      </div>

      <div className="cols">
        <section className="card" aria-label="Uczestnicy" style={{ flex: "999 1 560px", minWidth: 0 }}>
          <div className="card-h">
            <h2 className="h2">Uczestnicy</h2>
            <span className="small muted">
              {guests.filter((g) => g.status === "going").length} zapisanych{e.capacity ? ` z ${e.capacity} miejsc` : ""} · {guests.filter((g) => g.present).length} {t.present.toLowerCase()}
            </span>
          </div>
          {uni && (
            <p className="small" style={{ margin: 0, padding: "12px 20px", background: "var(--info-bg)", lineHeight: 1.5 }}>
              Najlepszych wskazuje koordynator uczelni: <b>{uni.coordinator}</b>.{" "}
              <a href={`${base}/uczelnia/${uni.token}`} target="_blank" rel="noreferrer" style={{ fontWeight: 700 }}>Panel koordynatora</a>
            </p>
          )}
          <div className="tbl-wrap">
            <table style={{ minWidth: 640 }}>
              <thead><tr><th>Osoba</th><th>Etap</th><th>Mieszka</th><th>Status</th><th style={{ textAlign: "right" }}>Akcja</th></tr></thead>
              <tbody>
                {guests.map((g) => (
                  <tr key={g.id}>
                    <td><Link href={`/studenci/${g.student_id}`} style={{ fontWeight: 700 }}>{g.name}</Link><br /><span className="small muted">{[g.uni_short, g.year_label].filter(Boolean).join(" · ")}</span></td>
                    <td><StageChip level={g.level} /></td>
                    <td><StayChip km={g.km} /></td>
                    <td>{g.present ? <span className="chip lime">{t.present.toLowerCase()} ✓</span> : <span className={`chip ${ST[g.status][1]}`}>{ST[g.status][0]}</span>}</td>
                    <td style={{ textAlign: "right" }}>
                      <span className="actions" style={{ justifyContent: "flex-end", gap: 6, flexWrap: "nowrap" }}>
                        {(started || g.status === "going") && g.status !== "declined" && (
                          <form action={togglePresent} className="inline">
                            <input type="hidden" name="id" value={g.id} />
                            <button className={`btn-o sm${g.present ? " on" : ""}`} aria-pressed={!!g.present}>{g.present ? "Cofnij" : t.present}</button>
                          </form>
                        )}
                        {!g.present && g.status === "waiting" && (
                          <form action={setGuestStatus} className="inline">
                            <input type="hidden" name="id" value={g.id} />
                            <input type="hidden" name="status" value="going" />
                            <button className="btn2 sm">Potwierdził</button>
                          </form>
                        )}
                        {!g.present && g.status !== "declined" && (
                          <form action={setGuestStatus} className="inline">
                            <input type="hidden" name="id" value={g.id} />
                            <input type="hidden" name="status" value="declined" />
                            <button className="btn2 sm">Odmowa</button>
                          </form>
                        )}
                        <form action={deleteGuest} className="inline">
                          <input type="hidden" name="id" value={g.id} />
                          <button className="x" aria-label={`Usuń z listy: ${g.name}`}>×</button>
                        </form>
                      </span>
                    </td>
                  </tr>
                ))}
                {guests.length === 0 && <tr><td colSpan={5}><p className="empty">Nikt jeszcze nie jest zapisany. Pokaż kod QR albo zaproś grupę docelową.</p></td></tr>}
              </tbody>
            </table>
          </div>
          <details className="add" style={{ padding: "14px 20px" }}>
            <summary className="link">+ Dodaj osobę z programu</summary>
            <form action={addGuest} className="actions" style={{ marginTop: 10 }}>
              <input type="hidden" name="event_id" value={e.id} />
              <select name="student_id" required style={{ width: 280 }} aria-label="Osoba">
                {students.filter((s) => !inList.has(s.id)).map((s) => <option key={s.id} value={s.id}>{s.name} · etap {s.level}</option>)}
              </select>
              <Submit className="btn sm">Zaproś</Submit>
            </form>
          </details>
        </section>

        <aside className="col-side">
          <section className="card pad stack" aria-label="Kod QR" style={{ alignItems: "center", textAlign: "center" }}>
            <span className="lbl">Zapis na to wydarzenie</span>
            <Qr url={url} size={200} />
            <span className="small muted" style={{ wordBreak: "break-all" }}>{url}</span>
            <a className="btn btn-lime" href={`/kod?e=${e.id}`} target="_blank" rel="noreferrer">Pokaż na ekranie</a>
          </section>
          {e.gains && (
            <section className="card pad stack">
              <span className="lbl">Co zyskuje student</span>
              {e.gains.split("\n").filter(Boolean).map((x) => <span key={x} className="check-li">{x}</span>)}
            </section>
          )}
          {e.transport && (
            <section className="card pad stack">
              <span className="lbl">Bezpłatny dojazd</span>
              {e.transport.split("\n").filter(Boolean).map((x) => <span key={x} style={{ fontSize: 14 }}>{x}</span>)}
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
