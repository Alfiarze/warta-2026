import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { addGuest, deleteEvent, deleteGuest, inviteFromIndex, remindGuest, setGuestStatus, togglePresent } from "@/app/actions";
import { EVENT_TYPES, levelName } from "@/lib/constants";
import { getEvent, getGuests, getPlaces, getStudents } from "@/lib/data";
import { PLANT, distanceKm } from "@/lib/places";
import { signupLink } from "@/lib/signup";
import { dayMonth, longDate } from "@/lib/format";
import { ConfirmButton, Submit } from "@/components/ui";

const TABS = [["going", "Zapisani"], ["waiting", "Bez odpowiedzi"], ["declined", "Odmowy"]] as const;

export default async function Wydarzenie({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  await connection();
  const { id } = await params;
  const { tab = "going" } = await searchParams;
  const e = getEvent(Number(id));
  if (!e) notFound();
  const guests = getGuests(e.id);
  const students = getStudents();
  const t = EVENT_TYPES[e.type];
  const places = getPlaces();
  const here = places.find((p) => p.name === e.place);
  const plant = places.find((p) => p.name === PLANT);
  const dist = e.place === PLANT ? "Cementownia Warta" : here && plant ? `${distanceKm(here, plant)} km od zakładu` : "";
  const signup = await signupLink(e.id);
  const dm = dayMonth(e.date);
  const by = (s: string) => guests.filter((g) => g.status === s);
  const present = guests.filter((g) => g.present).length;
  const invitedIds = new Set(guests.map((g) => g.student_id).filter(Boolean));
  const level1 = students.filter((s) => s.level === 1 && !invitedIds.has(s.id));
  const rows = by(tab);

  const stats: [string, string, number | string][] = [
    ["", "Zaproszeni", guests.length],
    ["going", "Zapisani", by("going").length],
    ["waiting", "Bez odpowiedzi", by("waiting").length],
    ["declined", "Odmowy", by("declined").length],
    ["", "Wolne miejsca", e.capacity ? Math.max(e.capacity - by("going").length, 0) : "–"],
  ];

  return (
    <>
      <nav aria-label="Ścieżka nawigacji" className="crumbs">
        <Link href="/wydarzenia">Sygnały i wydarzenia</Link> / {e.title}
      </nav>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
        <div className="datebox" style={{ width: 76, height: 82, background: t.color, color: t.on }}>
          <b style={{ fontSize: 30 }}>{dm.day}</b><span style={{ fontSize: 13 }}>{dm.month}</span>
        </div>
        <div style={{ flex: 1, minWidth: 280, display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="chip" style={{ alignSelf: "flex-start", background: t.tint, color: t.ink }}>{t.label}</span>
          <h1 className="h1" style={{ fontSize: 30 }}>{e.title}</h1>
          <span style={{ color: "var(--ink-2)" }}>
            {longDate(e.date)}{e.time ? `, ${e.time}` : ""} · {[e.place, dist].filter(Boolean).join(", ")}
          </span>
        </div>
        <div className="actions">
          <form action={inviteFromIndex} className="inline">
            <input type="hidden" name="event_id" value={e.id} />
            <Submit>{level1.length ? `Zaproś z Indeksu (${level1.length} z poziomu 1)` : "Wszyscy z poziomu 1 zaproszeni"}</Submit>
          </form>
          <form action={deleteEvent} className="inline">
            <input type="hidden" name="id" value={e.id} />
            <ConfirmButton className="btn2" message="Usunąć wydarzenie razem z listą gości?">Usuń</ConfirmButton>
          </form>
        </div>
      </div>

      <div className="cols">
        <section className="card" aria-label="Uczestnicy" style={{ flex: "999 1 560px", minWidth: 0 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", borderBottom: "1px solid var(--line)" }}>
            {stats.map(([k, label, v]) => {
              const on = k === tab;
              const inner = (
                <>
                  <span className="lbl">{label}</span>
                  <span className="big" style={{ fontSize: 28 }}>{v}</span>
                </>
              );
              const style = { display: "flex", flexDirection: "column" as const, gap: 4, padding: "16px 18px", textDecoration: "none",
                background: on ? "var(--info-bg)" : "#fff", boxShadow: on ? "inset 0 -3px 0 var(--blue)" : undefined };
              return k ? <Link key={label} href={`?tab=${k}`} scroll={false} style={style} aria-pressed={on}>{inner}</Link> : <div key={label} style={style}>{inner}</div>;
            })}
          </div>
          <div className="tbl-wrap">
            <table style={{ minWidth: 640 }}>
              <thead>
                <tr><th>Osoba</th><th>Uczelnia</th><th>Poziom</th><th>Dojazd / uwagi</th><th style={{ textAlign: "right" }}>{tab === "going" ? "Obecność" : "Akcja"}</th></tr>
              </thead>
              <tbody>
                {rows.map((g) => (
                  <tr key={g.id}>
                    <td>{g.student_id ? <Link href={`/studenci/${g.student_id}`} style={{ fontWeight: 700 }}>{g.name}</Link> : <b>{g.name}</b>}</td>
                    <td>{g.uni || "–"}</td>
                    <td>{g.level ? `${g.level} · ${levelName(g.level)}` : "spoza Indeksu"}</td>
                    <td>{g.ride || "–"}</td>
                    <td style={{ textAlign: "right" }}>
                      <span className="actions" style={{ justifyContent: "flex-end", gap: 6, flexWrap: "nowrap" }}>
                        {tab === "going" && (
                          <form action={togglePresent} className="inline">
                            <input type="hidden" name="id" value={g.id} />
                            <button className={`btn-o sm${g.present ? " on" : ""}`} aria-pressed={!!g.present}>{g.present ? "Obecny ✓" : "Oznacz obecność"}</button>
                          </form>
                        )}
                        {tab === "waiting" && (
                          <>
                            <form action={remindGuest} className="inline">
                              <input type="hidden" name="id" value={g.id} />
                              <button className="btn2 sm" disabled={!!g.reminded}>{g.reminded ? "Przypomniano" : "Przypomnij"}</button>
                            </form>
                            <form action={setGuestStatus} className="inline">
                              <input type="hidden" name="id" value={g.id} />
                              <input type="hidden" name="status" value="going" />
                              <button className="btn-o sm">Zapisany</button>
                            </form>
                            <form action={setGuestStatus} className="inline">
                              <input type="hidden" name="id" value={g.id} />
                              <input type="hidden" name="status" value="declined" />
                              <button className="btn2 sm">Odmowa</button>
                            </form>
                          </>
                        )}
                        {tab === "declined" && (
                          <form action={setGuestStatus} className="inline">
                            <input type="hidden" name="id" value={g.id} />
                            <input type="hidden" name="status" value="waiting" />
                            <button className="btn2 sm">Zaproś ponownie</button>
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
                {rows.length === 0 && <tr><td colSpan={5}><p className="empty">Nikogo w tej grupie.</p></td></tr>}
              </tbody>
            </table>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, padding: "14px 16px", fontSize: 13, color: "var(--ink-2)" }}>
            <span>Obecność osoby z Indeksu zapisuje sygnał{e.type === "zaklad" ? " i przenosi na poziom 2" : ""}.</span>
            {present > 0 && <b style={{ color: "var(--green-ink)" }}>Obecni: {present}</b>}
          </div>
          <details className="add" style={{ padding: "0 16px 16px" }}>
            <summary className="link">+ Dodaj gościa</summary>
            <form action={addGuest} className="form flat" style={{ marginTop: 12 }}>
              <input type="hidden" name="event_id" value={e.id} />
              <label>
                Student z Indeksu
                <select name="student_id" defaultValue="">
                  <option value="">— spoza Indeksu —</option>
                  {students.filter((s) => !invitedIds.has(s.id)).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <label>albo imię i nazwisko<input type="text" name="name" /></label>
              <label>Uczelnia<input type="text" name="uni" /></label>
              <label>Dojazd<input type="text" name="ride" placeholder="np. autokar z Łodzi" /></label>
              <label>
                Status
                <select name="status" defaultValue="going">
                  {TABS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </label>
              <div className="form-actions"><Submit>Dodaj</Submit></div>
            </form>
          </details>
        </section>

        <aside className="col-side">
          <section className="card pad stack" aria-label="Zapis przez kod QR">
            <h2 className="h2">Zapis przez kod QR</h2>
            <span className="small" style={{ color: "var(--ink-2)", lineHeight: 1.5 }}>
              Pokaż kod na stoisku lub wydrukuj na ulotce. Student wypełnia krótki formularz na telefonie i od razu trafia do Indeksu i na listę gości.
            </span>
            <div style={{ width: 180, alignSelf: "center" }} dangerouslySetInnerHTML={{ __html: signup.svg }} />
            <a href={signup.url} target="_blank" className="small" style={{ wordBreak: "break-all" }}>{signup.url}</a>
          </section>
          {e.agenda && (
            <section className="card pad" aria-label="Program dnia">
              <h2 className="h2" style={{ marginBottom: 8 }}>Program dnia</h2>
              {e.agenda.split("\n").filter(Boolean).map((line) => {
                const m = line.match(/^(\d{1,2}:\d{2})\s+(.*)$/);
                return (
                  <div key={line} style={{ display: "flex", gap: 14, padding: "8px 0", borderTop: "1px solid var(--line-2)" }}>
                    <b style={{ fontSize: 14, color: "var(--blue)", width: 48, flex: "none" }}>{m?.[1] ?? "•"}</b>
                    <span style={{ fontSize: 14, lineHeight: 1.45 }}>{m?.[2] ?? line}</span>
                  </div>
                );
              })}
            </section>
          )}
          {e.transport && (
            <section className="card pad stack" aria-label="Dojazd">
              <h2 className="h2">Bezpłatny dojazd</h2>
              {e.transport.split("\n").filter(Boolean).map((l) => <span key={l} style={{ fontSize: 14 }}>{l}</span>)}
            </section>
          )}
          {e.invite && (
            <section className="card pad stack">
              <span className="lbl">Warto zaprosić</span>
              <span style={{ fontSize: 14, color: "var(--ink-2)" }}>{e.invite}</span>
            </section>
          )}
          <section className="dark" aria-label="Po wydarzeniu">
            <span className="lbl">Po wydarzeniu</span>
            <p>Oznacz obecność. Każda osoba z Indeksu dostaje sygnał „{e.title}”{e.type === "zaklad" ? " i przechodzi na poziom 2 „Zna zakład”" : ""}.</p>
          </section>
        </aside>
      </div>
    </>
  );
}
