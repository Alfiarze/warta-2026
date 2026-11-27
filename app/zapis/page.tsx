import type { Metadata } from "next";
import { connection } from "next/server";
import { publicSignup } from "@/app/actions";
import { getEvent, getPlaces, getUnis } from "@/lib/data";
import { longDate } from "@/lib/format";
import { Submit } from "@/components/ui";

export const metadata: Metadata = { title: "Zapisz się – Cementownia Warta" };

export default async function Zapis({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  await connection();
  const { w } = await searchParams;
  const event = w ? getEvent(Number(w)) : undefined;
  const unis = getUnis().filter((u) => u.id !== "szk");
  const places = getPlaces();

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <header style={{ background: "var(--navy)", color: "#fff", padding: "20px 16px" }}>
        <div style={{ maxWidth: 560, margin: "0 auto", display: "flex", gap: 10, alignItems: "center" }}>
          <span className="brand-bar" aria-hidden="true" />
          <div>
            <span className="brand-name">Cementownia Warta</span>
            <span className="brand-sub">Program „Powrót do Warty”: praktyki, tematy prac, stypendia</span>
          </div>
        </div>
      </header>
      <main style={{ maxWidth: 560, margin: "0 auto", padding: "24px 16px 48px", display: "flex", flexDirection: "column", gap: 20 }}>
        <div className="stack" style={{ gap: 6 }}>
          <h1 className="h1" style={{ fontSize: 26 }}>{event ? event.title : "Zostańmy w kontakcie"}</h1>
          <span style={{ color: "var(--ink-2)", lineHeight: 1.5 }}>
            {event
              ? `${longDate(event.date)}${event.time ? `, ${event.time}` : ""} · ${event.place}. Zostaw kontakt, a zapiszemy Cię na listę i odezwiemy się z praktykami i tematami prac.`
              : "Zostaw kontakt, a odezwiemy się z płatnymi praktykami, tematami prac inżynierskich i stypendium."}
          </span>
        </div>

        <datalist id="miejsca">
          {places.map((p) => <option key={p.name} value={p.name} />)}
        </datalist>

        <form action={publicSignup} className="form" style={{ gridTemplateColumns: "1fr" }}>
          {event && <input type="hidden" name="event_id" value={event.id} />}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1 }} />
          <label>Imię i nazwisko *<input type="text" name="name" required autoComplete="name" /></label>
          <label>E-mail *<input type="email" name="email" required autoComplete="email" /></label>
          <label>Telefon<input type="tel" name="phone" autoComplete="tel" /></label>
          <label>
            Uczelnia
            <select name="uni_id" defaultValue="">
              <option value="">inna / szkoła średnia</option>
              {unis.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </label>
          <label>Inna uczelnia lub szkoła<input type="text" name="uni_other" placeholder="jeśli nie ma jej na liście" /></label>
          <label>Kierunek<input type="text" name="field" /></label>
          <label>Rok studiów<input type="text" name="year" placeholder="np. II rok, maturzysta" /></label>
          <label>Skąd pochodzisz (miejscowość)<input type="text" name="home" list="miejsca" autoComplete="off" placeholder="np. Wieluń" /></label>
          <label>Co Cię interesuje?<input type="text" name="interests" placeholder="np. automatyka, laboratorium, praktyki latem" /></label>
          {event?.transport && <label>Dojazd<input type="text" name="ride" placeholder="np. autokar z Łodzi, własny" /></label>}
          <label className="check" style={{ alignItems: "flex-start", fontWeight: 400, lineHeight: 1.45 }}>
            <input type="checkbox" name="consent" value="1" required style={{ marginTop: 2 }} />
            Zgadzam się na kontakt ze strony Cementowni Warta S.A. w sprawie praktyk, wydarzeń i programu stypendialnego. Dane przechowujemy do końca studiów i 12 miesięcy po nich. Mogę je usunąć w każdej chwili.
          </label>
          <div className="form-actions"><Submit>Zapisz się</Submit></div>
        </form>
      </main>
    </div>
  );
}
