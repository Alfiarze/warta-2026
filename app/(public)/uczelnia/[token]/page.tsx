import { notFound } from "next/navigation";
import { connection } from "next/server";
import { coordinatorPick } from "../../../actions";
import { STAGES } from "@/lib/constants";
import { getEvents, getGuests, getUniByToken } from "@/lib/data";
import { longDate } from "@/lib/format";
import { baseUrl } from "@/lib/url";
import Qr from "@/components/Qr";
import { Submit } from "@/components/ui";

export const metadata = { title: "Panel koordynatora · Powrót do Warty" };

export default async function Uczelnia({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const u = getUniByToken(token);
  if (!u) notFound();
  const tasks = getEvents().filter((e) => e.uni_id === u.id);
  const base = await baseUrl();

  return (
    <div className="m-wide">
      <section className="m-hero">
        <span className="m-tag">{u.name} · panel koordynatora</span>
        <h1 className="m-h1">Zadania z Cementownią Warta</h1>
        <p className="m-p">
          {u.coordinator}. Studenci zapisują się na zadanie kodem QR. Po ocenie projektów wskaż najlepszych:
          dostaną płatną praktykę lub temat pracy, a Warta stypendium. Pierwsza selekcja należy do uczelni.
        </p>
      </section>
      {tasks.map((e) => {
        const guests = getGuests(e.id);
        const picked = guests.filter((g) => g.present).length;
        return (
          <section key={e.id} className="m-card stack">
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "space-between" }}>
              <div className="stack" style={{ gap: 4, flex: 1, minWidth: 220 }}>
                <span className="lbl">Zadanie projektowe · start {longDate(e.date)}{e.time ? ` · ${e.time}` : ""}</span>
                <h2 className="m-h2">{e.title}</h2>
                <span className="small muted">{guests.length} uczestników · wskazanych {picked}</span>
              </div>
              <div className="stack" style={{ alignItems: "center", gap: 4 }}>
                <Qr url={`${base}/zapis?e=${e.id}`} size={110} />
                <span className="xs muted">zapis studentów</span>
              </div>
            </div>
            {guests.map((g) => (
              <div key={g.id} className="pick">
                <div style={{ flex: 1, minWidth: 180 }}>
                  <b>{g.name}</b>
                  <span className="small muted" style={{ display: "block" }}>{g.year_label} · teraz: {STAGES[g.level - 1].name}</span>
                </div>
                {g.present ? (
                  <span className="chip lime">Wskazany ✓</span>
                ) : (
                  <form action={coordinatorPick} className="pick-f">
                    <input type="hidden" name="token" value={token} />
                    <input type="hidden" name="id" value={g.id} />
                    <input type="text" name="note" placeholder="Za co? (opcjonalnie)" aria-label={`Uzasadnienie: ${g.name}`} />
                    <Submit className="btn sm">Wskaż</Submit>
                  </form>
                )}
              </div>
            ))}
            {guests.length === 0 && <p className="empty">Nikt jeszcze się nie zapisał. Pokaż studentom kod QR na zajęciach.</p>}
          </section>
        );
      })}
      {tasks.length === 0 && <p className="m-card">Brak zadań na ten semestr. Kadry Warty dodadzą je po uzgodnieniu tematów.</p>}
    </div>
  );
}
