import { connection } from "next/server";
import { register } from "../../actions";
import { EVENT_TYPES, HOME_OTHER, PLACES, STUDY_YEARS } from "@/lib/constants";
import { getEvent, getUnis } from "@/lib/data";
import { longDate } from "@/lib/format";
import { Submit } from "@/components/ui";

export const metadata = { title: "Dołącz do programu · Powrót do Warty" };

export default async function Zapis({ searchParams }: { searchParams: Promise<{ e?: string; usunieto?: string }> }) {
  await connection();
  const sp = await searchParams;
  const ev = sp.e ? getEvent(Number(sp.e)) : undefined;
  const unis = getUnis();

  if (sp.usunieto) {
    return (
      <section className="m-card stack">
        <h1 className="m-h1">Twoje dane zostały usunięte</h1>
        <p className="m-p">Nie przechowujemy już żadnych informacji o Tobie. Możesz wrócić do programu w każdej chwili.</p>
      </section>
    );
  }

  return (
    <>
      <section className="m-hero">
        {ev && <span className="m-tag">{EVENT_TYPES[ev.type].label} · {longDate(ev.date)}</span>}
        <h1 className="m-h1">{ev ? ev.title : "Studiuj gdzie chcesz. Wróć do pracy blisko domu."}</h1>
        <p className="m-p">Płatne praktyki z noclegiem, tematy prac na prawdziwych danych, stypendium i etat inżyniera w Cementowni Warta.</p>
      </section>

      <form action={register} className="m-card m-form">
        {ev && <input type="hidden" name="event_id" value={ev.id} />}
        <label>Imię i nazwisko<input type="text" name="name" required autoComplete="name" /></label>
        <label>E-mail<input type="email" name="email" required autoComplete="email" inputMode="email" /></label>
        <label>Telefon (opcjonalnie)<input type="tel" name="phone" autoComplete="tel" /></label>
        <label>
          Skąd jesteś?
          <select name="home" required defaultValue="">
            <option value="" disabled>Wybierz miejscowość rodzinną</option>
            {Object.keys(PLACES).map((p) => <option key={p}>{p}</option>)}
            {Object.keys(HOME_OTHER).map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <label>
          Gdzie się uczysz?
          <select name="uni_id" defaultValue="">
            <option value="">Inna uczelnia</option>
            {unis.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </label>
        <label>Kierunek lub klasa<input type="text" name="field" placeholder="np. Automatyka i robotyka" /></label>
        <label>
          Rok nauki
          <select name="year" defaultValue="I rok">
            {STUDY_YEARS.map(([label, short]) => <option key={short + label} value={short}>{label}</option>)}
          </select>
        </label>
        <label className="m-check">
          <input type="checkbox" name="consent" value="1" required />
          <span>Zgadzam się na kontakt od Cementowni Warta S.A. w sprawie programu „Powrót do Warty”. Dane trzymamy do końca studiów i rok po nich, a usuniesz je jednym kliknięciem.</span>
        </label>
        <Submit className="btn btn-lime m-btn">Dołączam</Submit>
      </form>
    </>
  );
}
