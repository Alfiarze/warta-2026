import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { deleteSignal, deleteStudent, setLevel, updateStudent } from "../../../actions";
import { SIGNAL_TYPES, STAGES, STAGE_COLORS, STAGE_P } from "@/lib/constants";
import { eventsFor, getSignals, getStudent, getStudentGuests, getUnis } from "@/lib/data";
import { ago, initials, longDate } from "@/lib/format";
import { baseUrl } from "@/lib/url";
import { ColdChip, SignalForm, StageChip, StayChip, StudentFields } from "@/components/bits";
import { ConfirmButton, Submit } from "@/components/ui";

export default async function Profil({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const s = getStudent(Number(id));
  if (!s) notFound();
  const signals = getSignals(s.id);
  const unis = getUnis();
  const base = await baseUrl();
  const mine = new Map(getStudentGuests(s.id).map((g) => [g.event_id, g]));
  const next = eventsFor(s).slice(0, 3);
  const stage = STAGES[s.level - 1];
  // Data dojścia do etapu: pierwszy sygnał „poziom” albo pierwszy sygnał w ogóle dla etapu 1.
  const BY_STAGE: Record<number, string[]> = { 2: ["wizyta"], 3: ["praktyka", "ocena"], 4: ["projekt"], 5: ["stypendium"] };
  const reached = (n: number) => {
    const old = [...signals].reverse();
    if (n === 1) return old[0]?.date;
    return old.find((x) => (x.type === "poziom" && x.title.startsWith(`Etap ${n}:`)) || BY_STAGE[n]?.includes(x.type))?.date;
  };

  return (
    <>
      <nav aria-label="Ścieżka nawigacji" className="crumbs"><Link href="/sciezka">Ścieżka</Link> / {stage.name} / {s.name}</nav>

      <section className="card pad" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
          <div className="avatar lg">{initials(s.name)}</div>
          <div style={{ flex: 1, minWidth: 260, display: "flex", flexDirection: "column", gap: 6 }}>
            <h1 className="h1" style={{ fontSize: 30 }}>{s.name}</h1>
            <span style={{ color: "var(--ink-2)" }}>{[s.field, s.uni_name, s.year_label].filter(Boolean).join(" · ")}{s.grad_year ? ` · dyplom ${s.grad_year}` : ""}</span>
            <div className="actions" style={{ gap: 6, marginTop: 4 }}>
              <StageChip level={s.level} />
              <StayChip km={s.km} />
              {s.home && <span className="chip">{s.home}</span>}
              <ColdChip status={s.status} />
              <span className="chip info" title="Etap × miejsce zamieszkania">szansa na etat {Math.round(s.potential * 100)}%</span>
            </div>
          </div>
          <div className="actions">
            {s.email && <a className="btn2" href={`mailto:${s.email}`}>Napisz</a>}
            <a className="btn2" href={`/moja/${s.token}`} target="_blank" rel="noreferrer">Strona studenta</a>
          </div>
        </div>

        <ol className="ladder" aria-label="Postęp na ścieżce">
          {STAGES.map((l, i) => {
            const st = l.n < s.level ? "done" : l.n === s.level ? "cur" : "";
            const date = l.n <= s.level ? reached(l.n) : undefined;
            return (
              <li key={l.n} className={st} style={{ ["--c" as string]: STAGE_COLORS[i] }}>
                <span className="ladder-n">{l.n < s.level ? "✓" : l.n}</span>
                <b>{l.name}</b>
                <span className="xs muted">{date ? longDate(date) : l.when}</span>
              </li>
            );
          })}
        </ol>

        {s.level < 6 && (
          <div className="nextbox">
            <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1, minWidth: 260 }}>
              <span className="lbl">Następny krok · szansa po nim {Math.round(STAGE_P[s.level] * s.stay.f * 100)}%</span>
              <b style={{ fontSize: 18 }}>{stage.hr}</b>
              <span className="small">Warta daje: {stage.offer}</span>
            </div>
            <div className="actions">
              {s.level > 1 && (
                <form action={setLevel} className="inline">
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="level" value={s.level - 1} />
                  <button className="btn2" title="Cofnij o etap" aria-label="Cofnij o etap">←</button>
                </form>
              )}
              <form action={setLevel} className="inline">
                <input type="hidden" name="id" value={s.id} />
                <input type="hidden" name="level" value={s.level + 1} />
                <Submit>Przenieś do: {STAGES[s.level].name}</Submit>
              </form>
            </div>
          </div>
        )}
      </section>

      <div className="cols">
        <section className="card" aria-label="Historia" style={{ flex: "999 1 560px", minWidth: 0 }}>
          <div className="card-h"><h2 className="h2">Historia · {signals.length}</h2></div>
          <div style={{ padding: "4px 24px 20px" }}>
            <details className="add" style={{ padding: "12px 0" }}>
              <summary className="link">+ Notatka lub sygnał</summary>
              <div style={{ marginTop: 12 }}><SignalForm studentId={s.id} /></div>
            </details>
            {signals.map((e) => (
              <div className="tl" key={e.id}>
                <span className={`tl-dot t-${e.type}`} aria-hidden="true" />
                <div className="body">
                  <span className="title">{e.title}{e.score ? <span className="chip ok" style={{ marginLeft: 8 }}>{e.score}/5</span> : null}</span>
                  {e.note && <span className="note">{e.note}</span>}
                  <span className="xs muted">{SIGNAL_TYPES[e.type]?.label ?? e.type}{e.author ? ` · ${e.author}` : ""}</span>
                </div>
                <span className="small muted" style={{ whiteSpace: "nowrap" }}>{ago(e.date)}</span>
                <form action={deleteSignal} className="inline">
                  <input type="hidden" name="id" value={e.id} />
                  <ConfirmButton className="x" message="Usunąć ten wpis?">×</ConfirmButton>
                </form>
              </div>
            ))}
          </div>
        </section>

        <aside className="col-side">
          <section className="card pad stack" aria-label="Najbliższe okazje">
            <span className="lbl">Najbliższe okazje dla tej osoby</span>
            {next.map((e) => (
              <Link key={e.id} href={`/wydarzenia/${e.id}`} className="mini-ev">
                <b>{e.title}</b>
                <span className="small muted">{longDate(e.date)} · {e.place}{e.near != null ? ` · ${e.near} km od domu` : ""}</span>
                {mine.get(e.id) && <span className="chip ok" style={{ alignSelf: "flex-start" }}>{mine.get(e.id)!.status === "going" ? "zapisany" : mine.get(e.id)!.status === "declined" ? "odmówił" : "zaproszony"}</span>}
              </Link>
            ))}
            {next.length === 0 && <span className="small muted">Brak zaplanowanych wydarzeń.</span>}
          </section>

          <section className="card pad stack" aria-label="Linki">
            <span className="lbl">Linki bez logowania</span>
            <span className="small">Opiekun praktyki ({s.mentor || "do wskazania"}) ocenia jednym kliknięciem:</span>
            <code className="code">{base}/ocena/{s.mentor_token}</code>
            <span className="small">Student widzi swoją ścieżkę:</span>
            <code className="code">{base}/moja/{s.token}</code>
          </section>

          <details className="card pad add">
            <summary className="link">Edytuj dane</summary>
            <form action={updateStudent} className="form flat" style={{ marginTop: 12, gridTemplateColumns: "1fr" }}>
              <input type="hidden" name="id" value={s.id} />
              <StudentFields unis={unis} s={s} />
              <div className="form-actions"><Submit>Zapisz</Submit></div>
            </form>
          </details>

          <section className="card pad stack" aria-label="Zgoda">
            <span className="small">Zgoda na kontakt: <b>{s.consent_date ? `od ${longDate(s.consent_date)}` : "brak"}</b>. Dane do końca studiów i 12 miesięcy po nich.</span>
            <form action={deleteStudent}>
              <input type="hidden" name="id" value={s.id} />
              <ConfirmButton className="link" message={`Trwale usunąć wszystkie dane: ${s.name}?`}>Usuń wszystkie dane tej osoby</ConfirmButton>
            </form>
          </section>
        </aside>
      </div>
    </>
  );
}
