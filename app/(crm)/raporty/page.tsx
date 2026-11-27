import { connection } from "next/server";
import { LEVELS, RETIREMENTS, SIGNAL_TYPES } from "@/lib/constants";
import { getSignals, getStudents } from "@/lib/data";

export default async function Raporty() {
  await connection();
  const students = getStudents();

  const funnel = LEVELS.map((l) => ({ name: l.name, n: students.filter((s) => s.level >= l.n).length, goal: l.n === 6 }));
  const max = funnel[0].n || 1;

  const grads = new Map<number, number>();
  students.forEach((s) => s.grad_year && grads.set(s.grad_year, (grads.get(s.grad_year) ?? 0) + 1));
  const gap = RETIREMENTS.map(([year, out]) => ({ year, out, inn: grads.get(year) ?? 0 }));
  const top = Math.max(...gap.map((g) => g.out), 1);

  const sources = new Map<string, { n: number; ok: number }>();
  for (const s of students) {
    const sig = getSignals(s.id);
    const first = sig[sig.length - 1]?.type ?? "kontakt";
    const r = sources.get(first) ?? { n: 0, ok: 0 };
    r.n++;
    if (s.level >= 3) r.ok++;
    sources.set(first, r);
  }

  const lost = funnel[0].n - funnel[1].n;
  const totalGrads = gap.reduce((a, g) => a + g.inn, 0);

  return (
    <>
      <div className="head">
        <div>
          <span className="kicker">Czy program działa</span>
          <h1 className="h1">Raporty</h1>
        </div>
        <a className="btn2" href="/api/export">Pobierz CSV</a>
      </div>

      <div className="cols">
        <section className="card pad stack" aria-label="Lejek ścieżki" style={{ flex: "999 1 560px", minWidth: 0 }}>
          <div className="head" style={{ alignItems: "baseline" }}>
            <h2 className="h2">Lejek: ilu studentów doszło do etapu</h2>
            <span className="small muted">stan na dziś</span>
          </div>
          {funnel.map((f, i) => (
            <div key={f.name} className="funnel">
              <b style={{ fontSize: 14 }}>{f.name}</b>
              <div className="bar"><div className={f.goal ? "goal" : undefined} style={{ width: `${Math.round((f.n / max) * 100)}%` }}>{f.n}</div></div>
              <span className="small" style={{ textAlign: "right", color: "var(--ink-2)" }}>
                {i === 0 ? "start" : funnel[i - 1].n ? `${Math.round((f.n / funnel[i - 1].n) * 100)}% z poprz.` : "–"}
              </span>
            </div>
          ))}
          <span className="xs muted">Procent: ilu z poprzedniego etapu przeszło dalej.</span>
        </section>

        <section className="col-side" aria-label="Najważniejsze">
          <div className="note-box" style={{ borderLeftColor: "#a85a0c" }}>
            <span className="lbl" style={{ color: "var(--warn-ink)" }}>Największa strata</span>
            <span style={{ lineHeight: 1.5 }}>Między kontaktem a wizytą w zakładzie zatrzymało się {lost} z {funnel[0].n} osób. Zaproszenie na dzień otwarty powinno iść w tym samym tygodniu co targi.</span>
          </div>
          <div className="note-box" style={{ borderLeftColor: "#3f7a12" }}>
            <span className="lbl" style={{ color: "var(--green-ink)" }}>Co działa</span>
            <span style={{ lineHeight: 1.5 }}>{funnel[2].n} osób doszło do praktyki, {funnel[4].n} ma stypendium.</span>
          </div>
          <div className="dark">
            <span className="lbl">Skala wyzwania</span>
            <p>W latach {gap[0].year}–{gap[gap.length - 1].year} Indeks da {totalGrads} absolwentów, a odejdzie ok. {gap.reduce((a, g) => a + g.out, 0)} osób. Potrzeba więcej kontaktów na poziomie 1 już teraz.</p>
          </div>
        </section>
      </div>

      <section className="card pad stack" aria-label="Luka pokoleniowa" style={{ gap: 16 }}>
        <div className="head">
          <h2 className="h2">Luka pokoleniowa: odejścia a absolwenci z Indeksu</h2>
          <div style={{ display: "flex", gap: 18, fontSize: 13, color: "var(--ink-2)" }}>
            <span style={{ display: "flex", gap: 6, alignItems: "center" }}><span style={{ width: 12, height: 12, background: "var(--blue)" }} />odejścia (szacunek)</span>
            <span style={{ display: "flex", gap: 6, alignItems: "center" }}><span style={{ width: 12, height: 12, background: "var(--green)" }} />absolwenci z Indeksu</span>
          </div>
        </div>
        <div className="gap" role="img" aria-label="Odejścia na emeryturę i absolwenci z Indeksu w kolejnych latach">
          {gap.map((g) => (
            <div key={g.year}>
              <div className="b" style={{ color: "var(--blue)" }}>{g.out}<i style={{ height: Math.round((g.out / top) * 200), background: "var(--blue)" }} /></div>
              <div className="b" style={{ color: "var(--green-ink)" }}>{g.inn}<i style={{ height: Math.max(Math.round((g.inn / top) * 200), 2), background: "var(--green)" }} /></div>
            </div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 16, padding: "0 8px" }}>
          {gap.map((g) => <b key={g.year} className="small" style={{ textAlign: "center" }}>{g.year}</b>)}
        </div>
        <span className="xs muted">Odejścia: poglądowo (ok. 30 rocznie dziś, ok. 60 w szczycie), do podmiany na dane kadr. Absolwenci: rok planowanego dyplomu studentów w Indeksie.</span>
      </section>

      <section className="card" aria-label="Źródła sygnałów">
        <div className="card-h"><h2 className="h2">Skąd przychodzą studenci, którzy idą dalej</h2></div>
        <div className="tbl-wrap">
          <table style={{ minWidth: 560 }}>
            <thead><tr><th>Pierwszy sygnał</th><th>Studenci</th><th>Doszli do praktyki</th><th>Konwersja</th></tr></thead>
            <tbody>
              {[...sources.entries()].sort((a, b) => b[1].n - a[1].n).map(([type, r]) => (
                <tr key={type}>
                  <td><b>{SIGNAL_TYPES[type]?.label ?? type}</b></td>
                  <td>{r.n}</td>
                  <td>{r.ok} z {r.n}</td>
                  <td>{Math.round((r.ok / r.n) * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <span className="xs muted">Policzone z {students.length} osób w Indeksie.</span>
    </>
  );
}
