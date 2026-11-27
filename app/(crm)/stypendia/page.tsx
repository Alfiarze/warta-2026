import Link from "next/link";
import { connection } from "next/server";
import { cancelScholarship, scholarshipNext, updateScholarship } from "@/app/actions";
import { SCHOLAR_STAGES } from "@/lib/constants";
import { getScholarships, getSignals, getStudents } from "@/lib/data";
import { initials } from "@/lib/format";
import { ConfirmButton, Submit } from "@/components/ui";

const RULES = [
  "Praktyka w Warcie z oceną opiekuna co najmniej 4/5.",
  "Projekt zaliczeniowy lub praca dyplomowa na temat z zakładu.",
  "Rekomendacja opiekuna z produkcji.",
  "Zobowiązanie do pracy przez [__] lata albo zwrot stypendium.",
];

export default async function Stypendia() {
  await connection();
  const students = getStudents();
  const schol = new Map(getScholarships().map((s) => [s.student_id, s]));

  const cands = students
    .filter((s) => s.level >= 3 && (schol.get(s.id)?.stage ?? 0) < 3)
    .map((s) => {
      const types = new Set(getSignals(s.id).map((x) => x.type));
      const checks: [string, boolean][] = [
        [types.has("praktyka") ? "Praktyka w Warcie" : "Brak praktyki w Warcie", types.has("praktyka")],
        ["Projekt lub praca z Warty", types.has("projekt") || types.has("temat")],
        ["Rekomendacja opiekuna", types.has("ocena")],
      ];
      return { s, checks, ok: checks[0][1] && checks[1][1], stage: schol.get(s.id)?.stage ?? 0 };
    });
  const deals = students.filter((s) => (schol.get(s.id)?.stage ?? 0) >= 2).map((s) => ({ s, d: schol.get(s.id)! }));
  const signed = deals.filter((x) => x.d.stage === 3).length;

  return (
    <>
      <div className="head">
        <div>
          <span className="kicker">Ostatni krok przed etatem</span>
          <h1 className="h1">Stypendia i umowy</h1>
          <span style={{ color: "var(--ink-2)" }}>Stypendium w zamian za zobowiązanie do pracy w Warcie po dyplomie.</span>
        </div>
      </div>

      <div className="grid">
        {[
          ["Podpisane umowy", signed, `${deals.length - signed} w przygotowaniu`],
          ["Spełniają warunki", cands.filter((c) => c.ok).length, "praktyka oraz projekt lub praca"],
          ["Rozmowy umówione", cands.filter((c) => c.stage === 1).length, "czekają na projekt umowy"],
          ["Kandydaci", cands.length, "poziom 3 i wyżej"],
        ].map(([l, v, h]) => (
          <div key={l as string} className="kpi" style={{ borderTop: "5px solid var(--blue)" }}>
            <span className="small muted" style={{ fontWeight: 600 }}>{l}</span>
            <span className="big">{v}</span>
            <span className="small">{h}</span>
          </div>
        ))}
      </div>

      <div className="cols">
        <div className="col-main">
          <section className="card" aria-label="Kandydaci">
            <div className="card-h"><h2 className="h2">Kandydaci do stypendium</h2></div>
            {cands.map(({ s, checks, ok, stage }) => (
              <div key={s.id} className="row" style={{ flexWrap: "wrap", alignItems: "center", gap: 16 }}>
                <div className="avatar">{initials(s.name)}</div>
                <div style={{ flex: 1, minWidth: 220, display: "flex", flexDirection: "column", gap: 3 }}>
                  <Link href={`/studenci/${s.id}`} style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)", textDecoration: "none" }}>{s.name}</Link>
                  <span className="small" style={{ color: "var(--ink-2)" }}>{[s.uni_name, s.field, s.year].filter(Boolean).join(" · ")}</span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, flex: 1, minWidth: 240 }}>
                  {checks.map(([t, v]) => <span key={t} className={`chip ${v ? "ok" : "warn"}`}>{v ? "✓" : "–"} {t}</span>)}
                </div>
                {ok ? (
                  <form action={scholarshipNext} className="inline">
                    <input type="hidden" name="student_id" value={s.id} />
                    <Submit className={stage === 0 ? "btn-o sm" : "btn sm"}>
                      {stage === 0 ? "Umów rozmowę" : stage === 1 ? "Przygotuj umowę" : "Oznacz: umowa podpisana"}
                    </Submit>
                  </form>
                ) : (
                  <Link className="btn2 sm" href={`/studenci/${s.id}`}>Zaproponuj praktykę</Link>
                )}
              </div>
            ))}
            {cands.length === 0 && <p className="empty" style={{ margin: 20 }}>Brak kandydatów na poziomie 3 i wyżej.</p>}
          </section>

          <section className="card" aria-label="Umowy">
            <div className="card-h"><h2 className="h2">Umowy</h2></div>
            <div className="tbl-wrap">
              <table style={{ minWidth: 820 }}>
                <thead><tr><th>Stypendysta</th><th>Uczelnia</th><th>Stypendium · zobowiązanie · start etatu</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {deals.map(({ s, d }) => (
                    <tr key={s.id}>
                      <td><Link href={`/studenci/${s.id}`} style={{ fontWeight: 700 }}>{s.name}</Link></td>
                      <td>{[s.uni_short, s.field, s.year].filter(Boolean).join(" · ")}</td>
                      <td>
                        <form action={updateScholarship} style={{ display: "flex", gap: 6 }}>
                          <input type="hidden" name="student_id" value={s.id} />
                          <input type="text" name="amount" defaultValue={d.amount} placeholder="[__ zł] / mies." aria-label="Kwota stypendium" style={{ width: 130, height: 32 }} />
                          <input type="text" name="years" defaultValue={d.years} placeholder="[__] lata" aria-label="Okres zobowiązania" style={{ width: 90, height: 32 }} />
                          <input type="text" name="start" defaultValue={d.start} placeholder="start etatu" aria-label="Start etatu" style={{ width: 120, height: 32 }} />
                          <Submit className="btn-o sm">Zapisz</Submit>
                        </form>
                      </td>
                      <td><span className={`chip ${d.stage === 3 ? "ok" : "warn"}`}>{SCHOLAR_STAGES[d.stage]}</span></td>
                      <td>
                        <form action={cancelScholarship} className="inline">
                          <input type="hidden" name="student_id" value={s.id} />
                          <ConfirmButton className="x" message="Usunąć umowę z listy?">×</ConfirmButton>
                        </form>
                      </td>
                    </tr>
                  ))}
                  {deals.length === 0 && <tr><td colSpan={5}><p className="empty">Brak umów.</p></td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside className="col-side">
          <section className="dark" aria-label="Warunki">
            <span className="lbl">Warunki programu</span>
            {RULES.map((r, i) => (
              <div key={r} style={{ display: "flex", gap: 10, fontSize: 14, lineHeight: 1.5, color: "#c9d6e4" }}>
                <b style={{ color: "var(--green)" }}>{i + 1}</b><span>{r}</span>
              </div>
            ))}
          </section>
          <section className="card pad stack" aria-label="Wzór">
            <span className="lbl">Wzór z branży</span>
            <span style={{ fontSize: 14, lineHeight: 1.55, color: "var(--ink-2)" }}>
              Płatne praktyki dla najlepszych studentów, stypendium dla dobrze ocenionych, a potem praca. Kto nie przyszedł, oddawał pieniądze.
            </span>
          </section>
        </aside>
      </div>
      <span className="xs muted">Kwoty i okres zobowiązania do decyzji zarządu.</span>
    </>
  );
}
