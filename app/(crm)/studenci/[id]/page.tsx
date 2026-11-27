import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  addNote, completeNextStep, deleteNote, deleteSignal, deleteStudent, remindLater, setLevel, updateNextStep, updateStudent,
} from "@/app/actions";
import { LEVELS, SCHOLAR_STAGES, levelName } from "@/lib/constants";
import { getNotes, getScholarships, getSignals, getStudent, getUniTasks, getUnis } from "@/lib/data";
import { ago, initials, longDate } from "@/lib/format";
import { SignalDot, SignalForm, StatusChip, StudentFields } from "@/components/shared";
import { ConfirmButton, Submit } from "@/components/ui";

const TABS = [["os", "Oś czasu"], ["profil", "Profil"], ["praca", "Praca i projekty"], ["notatki", "Notatki"]] as const;

export default async function Profil({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  await connection();
  const { id } = await params;
  const { tab = "os" } = await searchParams;
  const s = getStudent(Number(id));
  if (!s) notFound();
  const signals = getSignals(s.id);
  const notes = getNotes(s.id);
  const work = getUniTasks().filter((t) => t.picked_id === s.id);
  const schol = getScholarships().find((x) => x.student_id === s.id);
  const unis = getUnis();

  const facts: [string, string][] = [
    ["Uczelnia", s.uni_name ?? "–"],
    ["Kierunek i rok", [s.field, s.year].filter(Boolean).join(", ") || "–"],
    ["Planowany dyplom", s.grad_year ? String(s.grad_year) : "[do ustalenia]"],
    ["Miejscowość rodzinna", s.home ? `${s.home}${s.km != null ? `, ${s.km} km od zakładu` : ""}` : "–"],
    ["Zainteresowania", s.interests || "–"],
    ["Pierwszy sygnał", signals.length ? `${signals[signals.length - 1].title}, ${longDate(signals[signals.length - 1].date)}` : "–"],
    ["Kontakt", [s.email, s.phone].filter(Boolean).join(" · ") || "[e-mail] · [telefon]"],
    ["Preferowany kontakt", s.preferred_contact || "–"],
  ];

  return (
    <>
      <nav aria-label="Ścieżka nawigacji" className="crumbs">
        <Link href="/studenci">Studenci</Link> / <Link href="/sciezka">{levelName(s.level)}</Link> / {s.name}
      </nav>

      <section className="card pad" aria-label="Student" style={{ borderTop: "5px solid var(--blue)", display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
          <div className="avatar lg">{initials(s.name)}</div>
          <div style={{ flex: 1, minWidth: 260, display: "flex", flexDirection: "column", gap: 6 }}>
            <h1 className="h1" style={{ fontSize: 30 }}>{s.name}</h1>
            <span style={{ color: "var(--ink-2)" }}>
              {[s.field, s.uni_name, s.year].filter(Boolean).join(" · ")}
              {s.grad_year ? ` (dyplom ${s.grad_year})` : ""}
            </span>
            <div className="actions" style={{ gap: 6, marginTop: 4 }}>
              {s.home && <span className="chip info">{s.home}{s.km != null ? ` · ${s.km} km od zakładu` : ""}</span>}
              <span className="chip solid">Poziom {s.level}: {levelName(s.level)}</span>
              <span className="chip">Opiekun: {s.mentor || "brak"}</span>
              <StatusChip status={s.status} />
            </div>
          </div>
          <div className="actions">
            {s.email && <a className="btn2" href={`mailto:${s.email}`}>Napisz</a>}
            <Link className="btn2" href="?tab=notatki">Dodaj notatkę</Link>
            {s.level > 1 && (
              <form action={setLevel} className="inline">
                <input type="hidden" name="id" value={s.id} />
                <input type="hidden" name="level" value={s.level - 1} />
                <button className="btn2" title="Cofnij o poziom">←</button>
              </form>
            )}
            {s.level < 6 && (
              <form action={setLevel} className="inline">
                <input type="hidden" name="id" value={s.id} />
                <input type="hidden" name="level" value={s.level + 1} />
                <Submit>Przenieś do: {levelName(s.level + 1)}</Submit>
              </form>
            )}
          </div>
        </div>
        <ol className="steps" aria-label="Postęp na ścieżce">
          {LEVELS.map((l) => (
            <li key={l.n} className={l.n < s.level ? "done" : l.n === s.level ? "cur" : undefined}>{l.name}</li>
          ))}
        </ol>
      </section>

      <div className="cols">
        <section className="card" aria-label="Szczegóły" style={{ flex: "999 1 560px", minWidth: 0 }}>
          <div className="tabs" role="tablist">
            {TABS.map(([k, label]) => (
              <Link key={k} href={`?tab=${k}`} scroll={false} role="tab" aria-selected={tab === k} className={tab === k ? "on" : undefined}>{label}</Link>
            ))}
          </div>

          {tab === "os" && (
            <div style={{ padding: "8px 24px 20px" }}>
              <details className="add" style={{ padding: "12px 0" }}>
                <summary className="link">+ Zapisz sygnał</summary>
                <div style={{ marginTop: 12 }}><SignalForm studentId={s.id} /></div>
              </details>
              {signals.map((e) => (
                <div className="tl" key={e.id}>
                  <SignalDot type={e.type} />
                  <div className="body">
                    <span className="title">{e.title}</span>
                    {e.note && <span className="note">{e.note}</span>}
                    {(e.author || e.place) && <span className="xs muted">{[e.place, e.author && `zapisał(a): ${e.author}`].filter(Boolean).join(" · ")}</span>}
                  </div>
                  <span className="small muted" style={{ whiteSpace: "nowrap" }}>{ago(e.date)}</span>
                  <form action={deleteSignal} className="inline">
                    <input type="hidden" name="id" value={e.id} />
                    <ConfirmButton className="x" message="Usunąć ten sygnał?">×</ConfirmButton>
                  </form>
                </div>
              ))}
              {signals.length === 0 && <p className="empty">Brak sygnałów.</p>}
            </div>
          )}

          {tab === "profil" && (
            <div style={{ padding: "12px 24px 24px", display: "flex", flexDirection: "column", gap: 20 }}>
              <dl style={{ margin: 0, display: "grid", gridTemplateColumns: "minmax(140px, 220px) 1fr" }}>
                {facts.map(([k, v]) => (
                  <div key={k} style={{ display: "contents" }}>
                    <dt style={{ padding: "12px 0", borderBottom: "1px solid var(--line-2)", fontSize: 14, fontWeight: 700, color: "var(--ink-3)" }}>{k}</dt>
                    <dd style={{ margin: 0, padding: "12px 0", borderBottom: "1px solid var(--line-2)", fontSize: 14 }}>{v}</dd>
                  </div>
                ))}
              </dl>
              <details className="add">
                <summary className="btn2" style={{ width: "fit-content" }}>Edytuj dane</summary>
                <form action={updateStudent} className="form flat" style={{ marginTop: 16 }}>
                  <input type="hidden" name="id" value={s.id} />
                  <StudentFields unis={unis} s={s} />
                  <div className="form-actions"><Submit>Zapisz zmiany</Submit></div>
                </form>
              </details>
            </div>
          )}

          {tab === "praca" && (
            <div style={{ padding: "20px 24px 24px", display: "flex", flexDirection: "column", gap: 12 }}>
              {work.map((w) => (
                <div key={w.id} style={{ border: "1px solid var(--line)", borderLeft: "5px solid var(--blue)", padding: "16px 18px", display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 240, flex: 1 }}>
                    <span className="lbl">{w.kind}</span>
                    <b style={{ fontSize: 16 }}>{w.title}</b>
                    <span style={{ fontSize: 14, color: "var(--ink-2)" }}>{[w.uni_short, w.course, w.period].filter(Boolean).join(" · ")}</span>
                  </div>
                  <span className={`chip ${w.status === "Szkic" ? "warn" : "ok"}`} style={{ alignSelf: "flex-start" }}>{w.status}</span>
                </div>
              ))}
              {schol && (
                <div style={{ border: "1px solid var(--line)", borderLeft: "5px solid var(--green)", padding: "16px 18px" }}>
                  <span className="lbl">Stypendium</span>
                  <div><b>{SCHOLAR_STAGES[schol.stage]}</b> {schol.start && <span className="muted">· start etatu: {schol.start}</span>}</div>
                </div>
              )}
              {work.length === 0 && !schol && <p className="empty">Brak projektów. Wskaż studenta przy zadaniu w zakładce <Link href="/uczelnie">Uczelnie i zadania</Link>.</p>}
            </div>
          )}

          {tab === "notatki" && (
            <div style={{ padding: "20px 24px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
              <form action={addNote} className="stack">
                <input type="hidden" name="student_id" value={s.id} />
                <label htmlFor="note" style={{ fontSize: 14, fontWeight: 700 }}>Nowa notatka (widzą ją kadry i opiekun)</label>
                <textarea id="note" name="text" rows={3} required placeholder="Np. po rozmowie telefonicznej: co planuje po studiach?" />
                <div><Submit>Zapisz notatkę</Submit></div>
              </form>
              {notes.map((n) => (
                <div key={n.id} style={{ background: "var(--bg)", border: "1px solid var(--line-2)", padding: "14px 16px", display: "flex", gap: 12 }}>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                    <span className="small"><b>{n.author}</b> · <span className="muted">{ago(n.date)}</span></span>
                    <span style={{ fontSize: 14, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{n.text}</span>
                  </div>
                  <form action={deleteNote} className="inline">
                    <input type="hidden" name="id" value={n.id} />
                    <ConfirmButton className="x" message="Usunąć notatkę?">×</ConfirmButton>
                  </form>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="col-side">
          <section className="next" aria-label="Następny krok">
            <span className="lbl">Następny krok</span>
            <form action={updateNextStep} className="stack" style={{ gap: 8 }}>
              <input type="hidden" name="id" value={s.id} />
              <textarea name="next_step" rows={3} defaultValue={s.next_step} placeholder="Co zrobić z tą osobą?" aria-label="Następny krok" style={{ border: 0 }} />
              <div className="actions">
                <Submit className="btn2 sm">Zapisz</Submit>
              </div>
            </form>
            {s.next_step && (
              <div className="actions">
                <form action={completeNextStep} className="inline">
                  <input type="hidden" name="id" value={s.id} />
                  <Submit>Zrobione</Submit>
                </form>
                <form action={remindLater} className="inline">
                  <input type="hidden" name="id" value={s.id} />
                  <Submit className="btn2">Przypomnij za 2 tyg.</Submit>
                </form>
              </div>
            )}
          </section>

          <section className="card pad stack" aria-label="Zgody">
            <span className="lbl">Zgody i dane</span>
            <span style={{ fontSize: 14 }}>
              Zgoda na kontakt w sprawie programu: <b>{s.consent_date ? `tak, od ${longDate(s.consent_date)}` : "brak"}</b>
            </span>
            <span className="small" style={{ color: "var(--ink-2)", lineHeight: 1.5 }}>
              Dane przechowujemy do końca studiów i 12 miesięcy po nich. Student może je usunąć w każdej chwili.
            </span>
            <form action={deleteStudent}>
              <input type="hidden" name="id" value={s.id} />
              <ConfirmButton className="link" message={`Trwale usunąć wszystkie dane: ${s.name}? Tego nie da się cofnąć.`}>
                Usuń dane na prośbę studenta
              </ConfirmButton>
            </form>
          </section>
        </aside>
      </div>
    </>
  );
}
