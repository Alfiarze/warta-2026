import Link from "next/link";
import { connection } from "next/server";
import { addUni, addUniTask, deleteUniTask, updateUni, updateUniTask } from "@/app/actions";
import { UNI_TASK_STATUSES } from "@/lib/constants";
import { getStudents, getUniTasks, getUnis } from "@/lib/data";
import { ConfirmButton, Submit } from "@/components/ui";

const KINDS = ["Zadanie projektowe", "Temat pracy inżynierskiej", "Temat pracy magisterskiej", "Warsztaty"];

export default async function Uczelnie({ searchParams }: { searchParams: Promise<{ u?: string }> }) {
  await connection();
  const { u: sel = "all" } = await searchParams;
  const unis = getUnis();
  const students = getStudents();
  const tasks = getUniTasks();
  const list = tasks.filter((t) => sel === "all" || t.uni_id === sel);
  const selUni = unis.find((x) => x.id === sel);

  return (
    <>
      <div className="head">
        <div>
          <span className="kicker">Pierwszą selekcję robi uczelnia</span>
          <h1 className="h1">Uczelnie i zadania projektowe</h1>
          <span style={{ color: "var(--ink-2)" }}>Warta daje zadanie z produkcji, prowadzący wskazuje najlepszych, a ich nazwiska trafiają do Indeksu.</span>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
        {unis.map((x) => {
          const on = sel === x.id;
          return (
            <Link key={x.id} href={on ? "/uczelnie" : `/uczelnie?u=${x.id}`} scroll={false} aria-pressed={on}
              style={{ display: "flex", flexDirection: "column", gap: 8, padding: 18, background: "#fff", textDecoration: "none", color: "var(--ink)",
                border: `1px solid ${on ? "var(--blue)" : "var(--line)"}`, boxShadow: `inset 0 5px 0 ${on ? "var(--blue)" : "#D1DFED"}` }}>
              <span className={`chip ${x.active ? "ok" : "info"}`} style={{ alignSelf: "flex-start" }}>{x.status}</span>
              <span style={{ fontFamily: "var(--serif)", fontSize: 18, fontWeight: 700, lineHeight: 1.3 }}>{x.name}</span>
              <span className="small" style={{ color: "var(--ink-2)", lineHeight: 1.45 }}>{x.city ? <b>{x.city} · </b> : null}{x.fields}</span>
              <span style={{ display: "flex", gap: 16, marginTop: 4 }}>
                <span style={{ display: "flex", flexDirection: "column" }}><b style={{ fontSize: 22, color: "var(--blue)" }}>{students.filter((s) => s.uni_id === x.id).length}</b><span className="xs muted">w Indeksie</span></span>
                <span style={{ display: "flex", flexDirection: "column" }}><b style={{ fontSize: 22, color: "var(--blue)" }}>{tasks.filter((t) => t.uni_id === x.id).length}</b><span className="xs muted">zadania</span></span>
              </span>
              <span className="small" style={{ color: "var(--ink-2)", borderTop: "1px solid var(--line-2)", paddingTop: 8 }}>Kontakt na uczelni: {x.contact || "–"}</span>
            </Link>
          );
        })}
      </div>

      {selUni && (
        <details className="add">
          <summary className="btn2" style={{ width: "fit-content" }}>Edytuj: {selUni.name}</summary>
          <form action={updateUni} className="form" style={{ marginTop: 12 }}>
            <input type="hidden" name="id" value={selUni.id} />
            <label className="wide">Kierunki<input type="text" name="fields" defaultValue={selUni.fields} /></label>
            <label>Status współpracy<input type="text" name="status" defaultValue={selUni.status} /></label>
            <label>Miasto<input type="text" name="city" list="miejsca" autoComplete="off" defaultValue={selUni.city ?? ""} /></label>
            <label>Kontakt na uczelni<input type="text" name="contact" defaultValue={selUni.contact} /></label>
            <label className="check"><input type="checkbox" name="active" value="1" defaultChecked={!!selUni.active} />Współpraca aktywna</label>
            <div className="form-actions"><Submit>Zapisz</Submit></div>
          </form>
        </details>
      )}

      <section className="card" aria-label="Zadania projektowe">
        <div className="card-h">
          <h2 className="h2">Zadania i tematy prac{selUni ? `: ${selUni.name}` : ""}</h2>
          {selUni && <Link href="/uczelnie" style={{ fontSize: 14, fontWeight: 600 }}>Pokaż wszystkie uczelnie</Link>}
        </div>
        <div className="tbl-wrap">
          <table style={{ minWidth: 900 }}>
            <thead>
              <tr><th>Zadanie lub temat</th><th>Uczelnia i kierunek</th><th>Termin</th><th>Zgłoszenia · wskazany · status</th><th></th></tr>
            </thead>
            <tbody>
              {list.map((t) => (
                <tr key={t.id}>
                  <td>
                    <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      <span className="xs muted" style={{ fontWeight: 700 }}>{t.kind}</span>
                      <b>{t.title}</b>
                      {t.picked_name && <Link href={`/studenci/${t.picked_id}`} className="small" style={{ fontWeight: 600 }}>{t.picked_name}</Link>}
                    </span>
                  </td>
                  <td>{[t.uni_short, t.course].filter(Boolean).join(" · ") || "–"}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{t.period || "–"}</td>
                  <td>
                    <form action={updateUniTask} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <input type="hidden" name="id" value={t.id} />
                      <input type="text" name="apps" defaultValue={t.apps} placeholder="zgłoszenia" aria-label="Zgłoszenia" style={{ width: 100, height: 32 }} />
                      <select name="picked_id" defaultValue={t.picked_id ?? ""} aria-label="Wskazany przez prowadzącego" style={{ width: 170, height: 32 }}>
                        <option value="">po ocenie</option>
                        {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                      <select name="status" defaultValue={t.status} aria-label="Status" style={{ width: 130, height: 32 }}>
                        {UNI_TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                      <Submit className="btn-o sm">Zapisz</Submit>
                    </form>
                  </td>
                  <td>
                    <form action={deleteUniTask} className="inline">
                      <input type="hidden" name="id" value={t.id} />
                      <ConfirmButton className="x" message="Usunąć zadanie?">×</ConfirmButton>
                    </form>
                  </td>
                </tr>
              ))}
              {list.length === 0 && <tr><td colSpan={5}><p className="empty">Brak zadań.</p></td></tr>}
            </tbody>
          </table>
        </div>
        <details className="add" style={{ padding: "14px 20px" }}>
          <summary className="link">+ Nowe zadanie lub temat pracy</summary>
          <form action={addUniTask} className="form flat" style={{ marginTop: 12 }}>
            <label className="wide">Tytuł *<input type="text" name="title" required /></label>
            <label>
              Rodzaj
              <select name="kind">{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
            </label>
            <label>
              Uczelnia
              <select name="uni_id" defaultValue={selUni?.id ?? ""}>
                <option value="">—</option>
                {unis.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </label>
            <label>Kierunek / szkoła<input type="text" name="course" /></label>
            <label>Termin<input type="text" name="period" placeholder="np. lato 2027" /></label>
            <label>
              Status
              <select name="status" defaultValue="Szkic">{UNI_TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
            </label>
            <div className="form-actions"><Submit>Dodaj</Submit></div>
          </form>
        </details>
      </section>

      <details className="add">
        <summary className="btn2" style={{ width: "fit-content" }}>+ Dodaj uczelnię lub szkołę</summary>
        <form action={addUni} className="form" style={{ marginTop: 12 }}>
          <label>Nazwa *<input type="text" name="name" required /></label>
          <label>Skrót<input type="text" name="short" placeholder="np. PWr" /></label>
          <label>Miasto<input type="text" name="city" list="miejsca" autoComplete="off" /></label>
          <label className="wide">Kierunki<input type="text" name="fields" /></label>
          <label>Status współpracy<input type="text" name="status" placeholder="Nowy kontakt" /></label>
          <label>Kontakt na uczelni<input type="text" name="contact" /></label>
          <label className="check"><input type="checkbox" name="active" value="1" />Współpraca aktywna</label>
          <div className="form-actions"><Submit>Dodaj</Submit></div>
        </form>
      </details>

      <section aria-label="Jak to działa" className="stages" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
        {[
          ["1", "Warta daje zadanie", "Prawdziwy problem z produkcji trafia na zajęcia projektowe jako temat dla chętnych."],
          ["2", "Prowadzący wskazuje najlepszych", "Ocenia ktoś, kto zna studentów od semestrów. Kadry dostają krótką listę zamiast stu zgłoszeń."],
          ["3", "Najlepsi idą dalej", "Dostają płatną praktykę i temat pracy. Wskazanie zapisuje się w Indeksie jako sygnał."],
        ].map(([n, t, d]) => (
          <div key={n} style={{ padding: 20, borderRight: "1px solid var(--line-2)", display: "flex", gap: 14 }}>
            <span style={{ fontFamily: "var(--serif)", fontSize: 32, fontWeight: 900, color: "var(--blue-2)", lineHeight: 1 }}>{n}</span>
            <span style={{ display: "flex", flexDirection: "column", gap: 4 }}><b style={{ fontSize: 15 }}>{t}</b><span className="small" style={{ lineHeight: 1.5, color: "var(--ink-2)" }}>{d}</span></span>
          </div>
        ))}
      </section>
    </>
  );
}
