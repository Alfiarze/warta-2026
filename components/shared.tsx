import { LEVELS, SIGNAL_TYPES, USER_SIGNAL_TYPES } from "@/lib/constants";
import type { Status, StudentRow, Uni } from "@/lib/data";
import { today } from "@/lib/format";
import { addSignal } from "@/app/actions";
import { Submit } from "./ui";

export function StatusChip({ status }: { status: Status }) {
  const cls = status === "Aktywny" ? "ok" : status === "Do kontaktu" ? "warn" : "";
  return <span className={`chip ${cls}`}>{status}</span>;
}

export function LevelDots({ level }: { level: number }) {
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span className="lvl" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <i key={n} className={n <= level ? "on" : undefined} />
        ))}
      </span>
      <span className="small" style={{ fontWeight: 600, color: "var(--ink)" }}>
        {level >= 6 ? "etat" : `${level}/5`}
      </span>
    </span>
  );
}

export function SignalDot({ type }: { type: string }) {
  return <span className="dot" style={{ background: SIGNAL_TYPES[type]?.color ?? "#0F3F76" }} aria-hidden="true" />;
}

/** Pola studenta – wspólne dla dodawania i edycji. */
export function StudentFields({ unis, s }: { unis: Uni[]; s?: Partial<StudentRow> }) {
  return (
    <>
      <label>
        Imię i nazwisko *
        <input type="text" name="name" required defaultValue={s?.name} />
      </label>
      <label>
        Uczelnia lub szkoła
        <select name="uni_id" defaultValue={s?.uni_id ?? ""}>
          <option value="">— brak —</option>
          {unis.map((u) => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
      </label>
      <label>
        Kierunek
        <input type="text" name="field" defaultValue={s?.field} />
      </label>
      <label>
        Rok studiów
        <input type="text" name="year" placeholder="np. II rok" defaultValue={s?.year} />
      </label>
      <label>
        Planowany dyplom (rok)
        <input type="number" name="grad_year" min={2020} max={2045} defaultValue={s?.grad_year ?? ""} />
      </label>
      <label>
        Miejscowość rodzinna
        <input type="text" name="home" list="miejsca" autoComplete="off" defaultValue={s?.home} />
      </label>
      <label>
        Odległość od zakładu (km)
        <input type="number" name="km" min={0} placeholder="policzy się sama z miejscowości" defaultValue={s?.km ?? ""} />
      </label>
      <label>
        Opiekun w zakładzie
        <input type="text" name="mentor" defaultValue={s?.mentor} />
      </label>
      <label>
        E-mail
        <input type="email" name="email" defaultValue={s?.email} />
      </label>
      <label>
        Telefon
        <input type="tel" name="phone" defaultValue={s?.phone} />
      </label>
      <label>
        Preferowany kontakt
        <input type="text" name="preferred_contact" placeholder="np. SMS, nie w sesji" defaultValue={s?.preferred_contact} />
      </label>
      <label>
        Zainteresowania
        <input type="text" name="interests" defaultValue={s?.interests} />
      </label>
      <label className="check wide">
        <input type="checkbox" name="consent" value="1" defaultChecked={s ? !!s.consent_date : true} />
        Zgoda na kontakt w sprawie programu
      </label>
    </>
  );
}

export function NewStudentFields() {
  return (
    <>
      <label>
        Poziom startowy
        <select name="level" defaultValue="1">
          {LEVELS.map((l) => (
            <option key={l.n} value={l.n}>{l.n}. {l.name}</option>
          ))}
        </select>
      </label>
      <label>
        Pierwszy sygnał
        <select name="signal_type" defaultValue="targi">
          {USER_SIGNAL_TYPES.map((t) => (
            <option key={t} value={t}>{SIGNAL_TYPES[t].label}</option>
          ))}
        </select>
      </label>
      <label>
        Gdzie był sygnał
        <input type="text" name="signal_place" list="miejsca" autoComplete="off" placeholder="np. Wrocław (domyślnie miasto uczelni)" />
      </label>
      <label>
        Notatka do sygnału
        <input type="text" name="signal_note" placeholder="np. Targi PWr, pytał o praktyki" />
      </label>
      <label className="wide">
        Następny krok
        <input type="text" name="next_step" placeholder="Co zrobić z tą osobą?" />
      </label>
    </>
  );
}

export function SignalForm({ studentId }: { studentId: number }) {
  return (
    <form action={addSignal} className="form flat">
      <input type="hidden" name="student_id" value={studentId} />
      <label>
        Rodzaj
        <select name="type" defaultValue="kontakt">
          {USER_SIGNAL_TYPES.map((t) => (
            <option key={t} value={t}>{SIGNAL_TYPES[t].label}</option>
          ))}
        </select>
      </label>
      <label>
        Data
        <input type="date" name="date" defaultValue={today()} />
      </label>
      <label>
        Gdzie
        <input type="text" name="place" list="miejsca" autoComplete="off" placeholder="domyślnie wg rodzaju" />
      </label>
      <label>
        Tytuł (opcjonalnie)
        <input type="text" name="title" placeholder="domyślnie wg rodzaju" />
      </label>
      <label className="wide">
        Opis
        <input type="text" name="note" placeholder="np. Ocena opiekuna 5/5" />
      </label>
      <div className="form-actions">
        <Submit>Zapisz sygnał</Submit>
      </div>
    </form>
  );
}
