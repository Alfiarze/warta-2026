import Link from "next/link";
import { connection } from "next/server";
import { addStudent } from "@/app/actions";
import { levelName } from "@/lib/constants";
import { getSignals, getStudents, getUnis, type Status } from "@/lib/data";
import { ago, initials } from "@/lib/format";
import { LevelDots, NewStudentFields, SignalDot, SignalForm, StatusChip, StudentFields } from "@/components/shared";
import { Submit } from "@/components/ui";

const FILTERS: ("Wszyscy" | Status)[] = ["Wszyscy", "Aktywny", "Do kontaktu", "Uśpiony"];

export default async function Studenci({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await connection();
  const sp = await searchParams;
  const filter = (FILTERS as string[]).includes(sp.f ?? "") ? (sp.f as Status) : "Wszyscy";
  const q = (sp.q ?? "").trim().toLowerCase();
  const all = getStudents();
  const unis = getUnis();

  const counts: Record<string, number> = { Wszyscy: all.length, Aktywny: 0, "Do kontaktu": 0, Uśpiony: 0 };
  all.forEach((s) => counts[s.status]++);
  const rows = all.filter(
    (s) =>
      (filter === "Wszyscy" || s.status === filter) &&
      (!q || [s.name, s.uni_name, s.home, s.field].some((v) => v?.toLowerCase().includes(q))),
  );
  const cur = rows.find((s) => String(s.id) === sp.s) ?? rows[0];
  const sigs = cur ? getSignals(cur.id) : [];
  const avg = all.length ? all.reduce((a, s) => a + Math.min(s.level, 5), 0) / all.length : 0;

  const href = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const m = { f: filter === "Wszyscy" ? undefined : filter, q: sp.q, s: sp.s, ...p };
    Object.entries(m).forEach(([k, v]) => v && u.set(k, v));
    const s = u.toString();
    return `/studenci${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <div className="head">
        <div>
          <span className="kicker">Program „Powrót do Warty”</span>
          <h1 className="h1">Studenci w Indeksie</h1>
        </div>
        <div className="actions">
          <form role="search" style={{ display: "flex" }}>
            {filter !== "Wszyscy" && <input type="hidden" name="f" value={filter} />}
            <input type="search" name="q" defaultValue={sp.q} placeholder="Szukaj: nazwisko, uczelnia, miejscowość" aria-label="Szukaj studenta" style={{ width: 300, height: 40 }} />
          </form>
          <div className="pills" role="group" aria-label="Widok" style={{ gap: 0 }}>
            <span className="pill on">Lista</span>
            <Link className="pill" href="/sciezka">Ścieżka</Link>
          </div>
          <a className="btn2" href="/api/export">Eksport CSV</a>
        </div>
      </div>

      <details className="add" open={sp.nowy === "1"}>
        <summary className="btn" style={{ width: "fit-content" }}>+ Dodaj studenta</summary>
        <form action={addStudent} className="form" style={{ marginTop: 12 }}>
          <StudentFields unis={unis} />
          <NewStudentFields />
          <div className="form-actions"><Submit>Zapisz w Indeksie</Submit></div>
        </form>
      </details>

      <div className="grid">
        <div className="kpi"><span className="small muted">W Indeksie</span><span className="big">{all.length}</span><span className="small">studentów i uczniów</span></div>
        <div className="kpi"><span className="small muted">Aktywni</span><span className="big">{counts.Aktywny}</span><span className="small">sygnał w ostatnich 3 miesiącach</span></div>
        <div className="kpi"><span className="small muted">Do kontaktu</span><span className="big">{counts["Do kontaktu"] + counts.Uśpiony}</span><span className="small">brak sygnału od ponad 3 miesięcy</span></div>
        <div className="kpi"><span className="small muted">Średni poziom</span><span className="big">{avg.toFixed(1).replace(".", ",")} / 5</span><span className="small">od kontaktu do stypendium</span></div>
      </div>

      <div className="pills">
        {FILTERS.map((f) => (
          <Link key={f} className={`pill${f === filter ? " on" : ""}`} href={href({ f: f === "Wszyscy" ? undefined : f, s: undefined })} aria-pressed={f === filter}>
            {f} · {counts[f]}
          </Link>
        ))}
        <span style={{ flex: 1 }} />
        <span className="small muted">sortowanie: ostatni sygnał</span>
      </div>

      <div className="cols">
        <section className="card tbl-wrap" aria-label="Lista studentów" style={{ flex: "999 1 560px", minWidth: 0 }}>
          <table style={{ minWidth: 720 }}>
            <thead>
              <tr><th>Student</th><th>Uczelnia · rok</th><th>Od zakładu</th><th>Poziom</th><th>Ostatni sygnał</th><th>Status</th></tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className={s.id === cur?.id ? "sel" : undefined}>
                  <td>
                    <Link href={href({ s: String(s.id) })} scroll={false} style={{ textDecoration: "none", display: "flex", flexDirection: "column", gap: 2 }}>
                      <b style={{ fontSize: 15 }}>{s.name}</b>
                      <span className="small muted">{s.field}</span>
                    </Link>
                  </td>
                  <td>{s.uni_name ?? "–"}<br />{s.year}</td>
                  <td>{s.km != null ? `${s.km} km` : "–"}</td>
                  <td><LevelDots level={s.level} /></td>
                  <td>{s.last_title ?? "–"}<br /><span className="small muted">{ago(s.last_date)}</span></td>
                  <td><StatusChip status={s.status} /></td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={6}><p className="empty">Nikogo nie znaleziono.</p></td></tr>
              )}
            </tbody>
          </table>
        </section>

        {cur && (
          <aside className="card pad" aria-label="Karta studenta" style={{ flex: "1 1 380px", minWidth: 0, display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
              <div className="avatar" style={{ width: 52, height: 52, fontSize: 18 }}>{initials(cur.name)}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1 }}>
                <h2 className="h2">{cur.name}</h2>
                <span style={{ fontSize: 14, color: "var(--ink-2)" }}>{[cur.field, cur.uni_name, cur.year].filter(Boolean).join(" · ")}</span>
                <span className="small muted">{cur.home || "–"} · opiekun: {cur.mentor || "brak"}</span>
                <Link href={`/studenci/${cur.id}`} className="small" style={{ fontWeight: 700 }}>Otwórz pełny profil</Link>
              </div>
              <StatusChip status={cur.status} />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                <b>Poziom {cur.level} · {levelName(cur.level)}</b>
                <span className="muted">do następnego: {cur.level < 6 ? levelName(cur.level + 1) : "–"}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 4 }} aria-hidden="true">
                {[1, 2, 3, 4, 5].map((n) => (
                  <span key={n} style={{ height: 8, borderRadius: 4, background: n <= cur.level ? "var(--blue)" : "var(--line)" }} />
                ))}
              </div>
            </div>

            <div className="next">
              <span className="lbl">Następny krok</span>
              <span style={{ fontSize: 15, lineHeight: 1.45 }}>{cur.next_step || "Nie ustalono. Ustaw go w profilu."}</span>
              <div><Link className="btn" href={`/studenci/${cur.id}`}>Przejdź do profilu</Link></div>
            </div>

            <details className="add">
              <summary className="btn2" style={{ width: "fit-content" }}>+ Zapisz nowy sygnał</summary>
              <div style={{ marginTop: 12 }}><SignalForm studentId={cur.id} /></div>
            </details>

            <div>
              <b style={{ fontSize: 14, display: "block", marginBottom: 8 }}>Historia sygnałów · {sigs.length}</b>
              {sigs.slice(0, 8).map((x) => (
                <div key={x.id} style={{ display: "flex", gap: 12, padding: "10px 0", borderTop: "1px solid var(--line-2)" }}>
                  <SignalDot type={x.type} />
                  <div style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1 }}>
                    <b style={{ fontSize: 14 }}>{x.title}</b>
                    {x.note && <span className="small" style={{ color: "var(--ink-2)" }}>{x.note}</span>}
                  </div>
                  <span className="small muted" style={{ whiteSpace: "nowrap" }}>{ago(x.date)}</span>
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>
    </>
  );
}
