import { HOME_OTHER, PLACES, SIGNAL_TYPES, STAGES, STAGE_COLORS, STUDY_YEARS, USER_SIGNAL_TYPES, stay } from "@/lib/constants";
import type { StudentRow, Uni } from "@/lib/data";
import { today } from "@/lib/format";
import { addSignal } from "@/app/actions";
import { Submit } from "./ui";

export function StageChip({ level }: { level: number }) {
  return (
    <span className="chip stage-chip">
      <i style={{ background: STAGE_COLORS[level - 1] }} aria-hidden="true" />
      {level}. {STAGES[level - 1].name}
    </span>
  );
}

export function StayChip({ km }: { km: number | null }) {
  const s = stay(km);
  return <span className={`chip ${s.tone}`} title="Kto mieszka bliżej, częściej zostaje na dłużej">{km != null ? `${km} km · ` : ""}{s.label}</span>;
}

export function ColdChip({ status }: { status: string }) {
  return status === "Stygnie" ? <span className="chip warn">stygnie</span> : null;
}

/** Pola studenta: dodawanie ręczne przez kadry i edycja w profilu. */
export function StudentFields({ unis, s }: { unis: Uni[]; s?: Partial<StudentRow> }) {
  const homeKnown = !s?.home || PLACES[s.home] || HOME_OTHER[s.home] != null;
  return (
    <>
      <label>Imię i nazwisko *<input type="text" name="name" required defaultValue={s?.name} /></label>
      <label>
        Uczelnia lub szkoła
        <select name="uni_id" defaultValue={s?.uni_id ?? ""}>
          <option value="">— inna —</option>
          {unis.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </label>
      <label>Kierunek lub klasa<input type="text" name="field" defaultValue={s?.field} /></label>
      <label>
        Rok nauki
        <select name="year" defaultValue={s?.year_label ?? "I rok"}>
          {STUDY_YEARS.map(([label, short]) => <option key={short + label} value={short}>{label}</option>)}
        </select>
      </label>
      <label>Rok dyplomu (puste = wylicz)<input type="number" name="grad_year" min={2020} max={2045} defaultValue={s?.grad_year ?? ""} /></label>
      <label>
        Miejscowość rodzinna
        <select name="home" defaultValue={homeKnown ? s?.home ?? "" : "Inna miejscowość do 50 km"}>
          <option value="">—</option>
          {Object.keys(PLACES).map((p) => <option key={p}>{p}</option>)}
          {Object.keys(HOME_OTHER).map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
      {!homeKnown && <input type="hidden" name="home_name" value={s?.home} />}
      <label>Odległość od zakładu, km (puste = wylicz)<input type="number" name="km" min={0} defaultValue={s?.km ?? ""} /></label>
      <label>E-mail<input type="email" name="email" defaultValue={s?.email} /></label>
      <label>Telefon<input type="tel" name="phone" defaultValue={s?.phone} /></label>
      {s && <label>Opiekun w zakładzie<input type="text" name="mentor" defaultValue={s.mentor} /></label>}
    </>
  );
}

export function SignalForm({ studentId }: { studentId: number }) {
  return (
    <form action={addSignal} className="form flat">
      <input type="hidden" name="student_id" value={studentId} />
      <label>
        Rodzaj
        <select name="type" defaultValue="notatka">
          {USER_SIGNAL_TYPES.map((t) => <option key={t} value={t}>{SIGNAL_TYPES[t].label}</option>)}
        </select>
      </label>
      <label>Data<input type="date" name="date" defaultValue={today()} /></label>
      <label className="wide">Treść<textarea name="note" rows={2} required placeholder="np. Rozmowa telefoniczna: chce wrócić na lato" /></label>
      <div className="form-actions"><Submit>Zapisz</Submit></div>
    </form>
  );
}
