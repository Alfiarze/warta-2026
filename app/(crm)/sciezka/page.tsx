import Link from "next/link";
import { connection } from "next/server";
import { setLevel } from "@/app/actions";
import { LEVELS, levelName } from "@/lib/constants";
import { getStudents, getUnis } from "@/lib/data";
import { ago } from "@/lib/format";

export default async function Sciezka({ searchParams }: { searchParams: Promise<{ u?: string }> }) {
  await connection();
  const { u = "all" } = await searchParams;
  const unis = getUnis();
  const students = getStudents().filter((s) => u === "all" || s.uni_id === u);

  return (
    <>
      <div className="head">
        <div>
          <span className="kicker">Program „Powrót do Warty”</span>
          <h1 className="h1">Ścieżka od pierwszego kontaktu do etatu</h1>
        </div>
        <div className="actions">
          <div className="pills" role="group" aria-label="Widok" style={{ gap: 0 }}>
            <Link className="pill" href="/studenci">Lista</Link>
            <span className="pill on" aria-current="page">Ścieżka</span>
          </div>
          <Link className="btn" href="/studenci?nowy=1">+ Dodaj studenta</Link>
        </div>
      </div>

      <div className="pills">
        {[{ id: "all", name: "Wszystkie uczelnie" }, ...unis].map((x) => (
          <Link key={x.id} href={x.id === "all" ? "/sciezka" : `/sciezka?u=${x.id}`} className={`pill${u === x.id ? " on" : ""}`} aria-pressed={u === x.id}>
            {x.name}
          </Link>
        ))}
        <span style={{ flex: 1 }} />
        <span className="small muted">„Dalej” przenosi studenta o poziom i zapisuje sygnał w historii.</span>
      </div>

      <div className="board-wrap">
        <div className="board">
          {LEVELS.map((L) => {
            const people = students.filter((s) => s.level === L.n);
            const goal = L.n === 6;
            return (
              <section key={L.n} aria-label={L.name} className={`lane${goal ? " goal" : ""}`}>
                <div className="lane-h">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="lbl">{L.step}</span>
                    <span className="count">{people.length}</span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{L.name}</h2>
                  <span className="xs" style={{ lineHeight: 1.4, color: "var(--ink-2)" }}>{L.rule}</span>
                </div>
                <div className="lane-b">
                  {people.map((p) => (
                    <article key={p.id} className="kcard">
                      <Link href={`/studenci/${p.id}`}>{p.name}</Link>
                      <span className="small" style={{ color: "var(--ink-2)", lineHeight: 1.35 }}>{[p.uni_short ?? p.uni_name, p.year].filter(Boolean).join(" · ")}</span>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                        {p.km != null && <span className="chip info" style={{ fontWeight: 600 }}>{p.km} km od zakładu</span>}
                        {p.status !== "Aktywny" && <span className="chip warn">brak sygnału</span>}
                      </div>
                      <div className="kcard-f">
                        <span className="xs muted" style={{ lineHeight: 1.35 }}>{p.last_title ? `${p.last_title.toLowerCase()} · ${ago(p.last_date)}` : "–"}</span>
                        <span style={{ display: "flex", gap: 4 }}>
                          {p.level > 1 && (
                            <form action={setLevel} className="inline">
                              <input type="hidden" name="id" value={p.id} />
                              <input type="hidden" name="level" value={p.level - 1} />
                              <button className="btn2 sm" style={{ height: 30, padding: "0 8px" }} aria-label={`Cofnij ${p.name} na poziom: ${levelName(p.level - 1)}`}>←</button>
                            </form>
                          )}
                          {p.level < 6 && (
                            <form action={setLevel} className="inline">
                              <input type="hidden" name="id" value={p.id} />
                              <input type="hidden" name="level" value={p.level + 1} />
                              <button className="btn-o sm" style={{ height: 30, padding: "0 10px" }} aria-label={`Przenieś ${p.name} na poziom: ${levelName(p.level + 1)}`}>Dalej →</button>
                            </form>
                          )}
                        </span>
                      </div>
                    </article>
                  ))}
                  {people.length === 0 && <p className="empty">{goal ? "Pierwszy etat po obronie stypendysty." : "Nikogo na tym poziomie dla wybranego filtra."}</p>}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
