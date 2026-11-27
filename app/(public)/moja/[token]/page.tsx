import { notFound } from "next/navigation";
import { connection } from "next/server";
import { forgetMe, rsvp } from "../../../actions";
import { EVENT_TYPES, STAGES, STAGE_COLORS } from "@/lib/constants";
import { eventsFor, getStudentByToken, getStudentGuests } from "@/lib/data";
import { longDate } from "@/lib/format";
import { ConfirmButton, Submit } from "@/components/ui";

export const metadata = { title: "Twoja ścieżka · Powrót do Warty" };

const PERKS = [
  ["Zarobki w czołówce regionu", "ok. 150% średniej, poziom energetyki i górnictwa"],
  ["Praca blisko domu", "stabilny etat, możesz tu zbudować dom"],
  ["Rozwój", "studia podyplomowe dofinansowane do 90%"],
];

export default async function Moja({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ nowy?: string }> }) {
  await connection();
  const { token } = await params;
  const { nowy } = await searchParams;
  const s = getStudentByToken(token);
  if (!s) notFound();
  const mine = new Map(getStudentGuests(s.id).map((g) => [g.event_id, g]));
  const events = eventsFor(s).slice(0, 4);
  const first = s.name.split(" ")[0];

  return (
    <>
      <section className="m-hero">
        {nowy && <span className="m-tag">Jesteś w programie ✓</span>}
        <h1 className="m-h1">Cześć, {first}! To Twoja ścieżka do Warty</h1>
        <p className="m-p">Sześć kroków od dziś do etatu inżyniera. Na każdym coś od nas dostajesz.</p>
      </section>

      <section className="m-card">
        <ol className="vpath">
          {STAGES.map((l, i) => {
            const st = l.n < s.level ? "done" : l.n === s.level ? "cur" : "";
            return (
              <li key={l.n} className={st} style={{ ["--c" as string]: STAGE_COLORS[i] }}>
                <span className="vpath-n">{l.n < s.level ? "✓" : l.n}</span>
                <div>
                  <b>{l.name}</b> <span className="xs muted">· {l.when}</span>
                  {l.n === s.level && <span className="m-tag" style={{ marginLeft: 6 }}>jesteś tutaj</span>}
                  {l.n === s.level && l.n < 6 && <p className="m-next">{l.student}</p>}
                  {l.n > s.level && l.n > 1 && STAGES[l.n - 2].offer && <span className="xs muted" style={{ display: "block" }}>Dostajesz: {STAGES[l.n - 2].offer.toLowerCase()}</span>}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {events.length > 0 && (
        <section className="stack" style={{ gap: 10 }}>
          <h2 className="m-h2">Najbliżej Ciebie</h2>
          {events.map((e) => {
            const g = mine.get(e.id);
            return (
              <article key={e.id} className="m-card m-ev">
                <span className="m-tag" style={{ background: EVENT_TYPES[e.type].tint, color: EVENT_TYPES[e.type].ink }}>{EVENT_TYPES[e.type].label}</span>
                <b>{e.title}</b>
                <span className="small muted">{longDate(e.date)}{e.time ? `, ${e.time}` : ""} · {e.place}{e.near != null && e.near < 60 ? ` · ${e.near} km od domu` : ""}</span>
                {e.transport && <span className="small">{e.transport.split("\n")[0]}</span>}
                {g?.status === "going" ? (
                  <span className="chip ok" style={{ alignSelf: "flex-start" }}>Zapisany ✓</span>
                ) : (
                  <form action={rsvp}>
                    <input type="hidden" name="token" value={s.token} />
                    <input type="hidden" name="event_id" value={e.id} />
                    <Submit className="btn m-btn">Zapisz mnie</Submit>
                  </form>
                )}
              </article>
            );
          })}
        </section>
      )}

      <section className="m-card stack">
        <h2 className="m-h2">Co daje etat w Warcie</h2>
        {PERKS.map(([a, b]) => <div key={a}><b>{a}</b><br /><span className="small muted">{b}</span></div>)}
      </section>

      <section className="m-foot">
        <span>Pytania? Dominika, dział kadr Cementowni Warta. Zapisz ten link, żeby wrócić do swojej ścieżki.</span>
        <form action={forgetMe}>
          <input type="hidden" name="token" value={s.token} />
          <ConfirmButton className="link small" message="Usunąć wszystkie Twoje dane z programu?">Usuń moje dane</ConfirmButton>
        </form>
      </section>
    </>
  );
}
