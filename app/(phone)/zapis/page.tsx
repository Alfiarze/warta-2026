"use client";

import { useRouter } from "next/navigation";

export default function Zapis() {
  const router = useRouter();
  return (
    <>
      <div className="m-top"><span className="mark">ZW</span>Zmiana Warty</div>
      <h1 className="m-h">Studiuj, gdzie chcesz. Pracuj blisko domu.</h1>
      <p className="m-p">Płatna praktyka, stypendium i etat inżyniera w Cementowni Warta. Kontakt najwyżej raz w miesiącu, tylko z konkretną ofertą.</p>
      <form className="m-card" style={{ gap: 12 }} onSubmit={(e) => { e.preventDefault(); router.push("/student"); }}>
        <label className="field">Imię i nazwisko<input required defaultValue="Kacper Nowak" /></label>
        <label className="field">E-mail<input type="email" required defaultValue="kacper@example.com" /></label>
        <label className="field">
          Skąd jesteś?
          <select defaultValue="Działoszyn">
            {["Trębaczew", "Działoszyn", "Pajęczno", "Wieluń", "Częstochowa", "Radomsko", "Sieradz", "Inna do 50 km", "Dalej niż 50 km"].map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
        <label className="field">
          Uczelnia i kierunek
          <input defaultValue="PŁ, Automatyka i robotyka" />
        </label>
        <label className="field">
          Rok studiów
          <select defaultValue="III rok">{["I rok", "II rok", "III rok", "IV rok", "V rok"].map((r) => <option key={r}>{r}</option>)}</select>
        </label>
        <label className="check"><input type="checkbox" required defaultChecked />Mam ukończone 18 lat.</label>
        <label className="check"><input type="checkbox" required defaultChecked />Zgadzam się na kontakt od Cementowni Warta w sprawie programu. Dane usuniesz jednym kliknięciem, a my sami usuwamy je po 24 miesiącach bez kontaktu.</label>
        <button className="btn lime block">Dołączam</button>
      </form>
    </>
  );
}
