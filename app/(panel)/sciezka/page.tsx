import Link from "next/link";
import { connection } from "next/server";
import { addStudent, inviteOne, todayDone, todayLater } from "../../actions";
import { SIGNAL_TYPES, STAGES, STAGE_COLORS } from "@/lib/constants";
import { getStudents, getToday, getUnis } from "@/lib/data";
import { ago, initials, longDate, plural } from "@/lib/format";
import { ColdChip, StageChip, StayChip, StudentFields } from "@/components/bits";
import { Submit } from "@/components/ui";

const KIND: Record<string, string> = { odpisz: "Napisał(a) sam(a)", oferta: "Gotowy na kolejny krok", stygnie: "Stygnie", zapros: "Zaproś dalej" };

export default async function Sciezka({ searchParams }: { searchParams: Promise<{ q?: string; u?: string; nowy?: string }> }) {
  await connection();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().toLowerCase();
  const u = sp.u ?? "";
  const unis = getUnis();
  const all = getStudents();
  const students = all
    .filter((s) => (!u || s.uni_id === u) && (!q || [s.name, s.uni_name, s.home, s.field].some((v) => v?.toLowerCase().includes(q))))
    .sort((a, b) => b.stay.f - a.stay.f || (b.last_date ?? "").localeCompare(a.last_date ?? ""));
  const today = getToday();
  const cold = all.filter((s) => s.status === "Stygnie" && s.level < 6).length;
  const href = (p: Record<string, string>) => {
    const m = new URLSearchParams(Object.entries({ q: sp.q ?? "", u, ...p }).filter(([, v]) => v));
    return `/sciezka${m.size ? `?${m}` : ""}`;
  };

  return (
    <>
      <div className="head">
        <div>
          <span className="kicker">{all.length} {plural(all.length, "osoba", "osoby", "osób")} w programie · {cold} {plural(cold, "stygnie", "stygną", "stygnie")}</span>
          <h1 className="h1">Ścieżka do etatu</h1>
          <span style={{ color: "var(--ink-2)" }}>Każdy etap to jedna oferta Warty. System sam podpowiada, kogo dziś ruszyć.</span>
        </div>
        <div className="actions">
          <form role="search" className="inline">
            {u && <input type="hidden" name="u" value={u} />}
            <input type="search" name="q" defaultValue={sp.q} placeholder="Szukaj: nazwisko, uczelnia, miejscowość" aria-label="Szukaj" style={{ width: 280 }} />
          </form>
          <a className="btn2" href="/api/export">Eksport CSV</a>
        </div>
      </div>

      {today.length > 0 && !q && !u && (
        <section aria-label="Dziś do ruszenia" className="stack">
          <h2 className="h2">Dziś do ruszenia <span className="muted small" style={{ fontFamily: "var(--sans)", fontWeight: 600 }}>· najpierw osoby z okolicy</span></h2>
          <div className="today">
            {today.map((t) => (
              <article key={t.s.id} className={`todo k-${t.kind}`}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div className="avatar">{initials(t.s.name)}</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                    <span className="lbl" style={{ color: "inherit" }}>{KIND[t.kind]}</span>
                    <Link href={`/studenci/${t.s.id}`} className="todo-n">{t.s.name}</Link>
                  </div>
                </div>
                <div className="actions" style={{ gap: 4 }}><StageChip level={t.s.level} /><StayChip km={t.s.km} /></div>
                <span className="small" style={{ color: "var(--ink-2)", lineHeight: 1.45 }}>{t.reason}</span>
                <b style={{ fontSize: 14, lineHeight: 1.4 }}>{t.todo}</b>
                <div className="actions" style={{ marginTop: "auto" }}>
                  {t.invite ? (
                    <form action={inviteOne} className="inline">
                      <input type="hidden" name="student_id" value={t.s.id} />
                      <input type="hidden" name="event_id" value={t.invite.id} />
                      <Submit className="btn sm">Zaproś: {longDate(t.invite.date).replace(/ \d{4}$/, "")}, {t.invite.place}</Submit>
                    </form>
                  ) : (
                    <form action={todayDone} className="inline">
                      <input type="hidden" name="id" value={t.s.id} />
                      <input type="hidden" name="todo" value={t.todo} />
                      <Submit className="btn sm">Zrobione</Submit>
                    </form>
                  )}
                  {t.kind === "odpisz" && t.s.email && <a className="btn2 sm" href={`mailto:${t.s.email}`}>Odpisz</a>}
                  <form action={todayLater} className="inline">
                    <input type="hidden" name="id" value={t.s.id} />
                    <button className="link small">Za 2 tygodnie</button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <div className="pills">
        <Link href={href({ u: "" })} className={`pill${!u ? " on" : ""}`}>Wszyscy</Link>
        {unis.map((x) => <Link key={x.id} href={href({ u: x.id })} className={`pill${u === x.id ? " on" : ""}`}>{x.short}</Link>)}
        <span style={{ flex: 1 }} />
        <details className="add" open={sp.nowy === "1"} style={{ position: "relative" }}>
          <summary className="btn2">+ Dodaj ręcznie</summary>
          <form action={addStudent} className="form pop">
            <StudentFields unis={unis} />
            <label>
              Skąd go znamy
              <select name="signal_type" defaultValue="targi">
                {["targi", "szkola", "kontakt", "wizyta", "praktyka"].map((t) => <option key={t} value={t}>{SIGNAL_TYPES[t].label}</option>)}
              </select>
            </label>
            <label className="wide">Notatka<input type="text" name="signal_note" placeholder="np. Targi PŁ, pytał o praktyki" /></label>
            <label className="check wide"><input type="checkbox" name="consent" value="1" required />Student zgodził się na kontakt w sprawie programu</label>
            <div className="form-actions"><Submit>Dodaj do programu</Submit></div>
          </form>
        </details>
      </div>

      <div className="board-wrap">
        <div className="board">
          {STAGES.map((L, i) => {
            const people = students.filter((s) => s.level === L.n);
            return (
              <section key={L.n} aria-label={L.name} className={`lane${L.n === 6 ? " goal" : ""}`} style={{ borderTopColor: STAGE_COLORS[i] }}>
                <div className="lane-h">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="lbl">Etap {L.n} · {L.when}</span>
                    <span className="count">{people.length}</span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>{L.name}</h2>
                  <span className="xs" style={{ color: "var(--ink-2)", lineHeight: 1.4 }}>{L.how}</span>
                  {L.offer && <span className="offer">Warta daje: <b>{L.offer}</b></span>}
                </div>
                <div className="lane-b">
                  {people.map((p) => (
                    <Link key={p.id} href={`/studenci/${p.id}`} className={`kcard${p.status === "Stygnie" ? " cold" : ""}`}>
                      <b>{p.name}</b>
                      <span className="small" style={{ color: "var(--ink-2)" }}>{[p.uni_short, p.year_label, p.grad_year && `dyplom ${p.grad_year}`].filter(Boolean).join(" · ")}</span>
                      <span className="actions" style={{ gap: 4 }}><StayChip km={p.km} /><ColdChip status={p.status} /></span>
                      <span className="xs muted">{p.last_title ? `${p.last_title} · ${ago(p.last_date)}` : "–"}</span>
                    </Link>
                  ))}
                  {people.length === 0 && <p className="empty">{L.n === 6 ? "Pierwszy etat po obronie stypendysty." : "Nikogo na tym etapie."}</p>}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
