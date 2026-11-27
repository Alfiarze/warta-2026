import { db } from "./db";
import { EVENT_TYPES, PLACES, STAGES, STAGE_P, stay } from "./constants";
import { ago, daysSince, today } from "./format";

export type Uni = { id: string; name: string; short: string; coordinator: string; coord_email: string; token: string | null };

export type Student = {
  id: number; token: string; mentor_token: string; name: string; uni_id: string | null; field: string; year_label: string; grad_year: number | null;
  home: string; km: number | null; email: string; phone: string; mentor: string; level: number; consent_date: string | null; snooze_until: string | null; created_at: string;
};

export type Status = "Aktywny" | "Stygnie";

export type StudentRow = Student & {
  uni_name: string | null; uni_short: string | null; last_date: string | null; last_type: string | null; last_title: string | null; last_note: string | null;
  best_score: number | null; status: Status; stay: ReturnType<typeof stay>; potential: number;
};

export type Signal = { id: number; student_id: number; event_id: number | null; type: string; title: string; note: string; score: number | null; date: string; author: string };
export type EventRow = { id: number; type: string; title: string; uni_id: string | null; place: string; date: string; time: string; capacity: number | null; gains: string; transport: string; going: number; total: number; present: number };
export type Guest = { id: number; event_id: number; student_id: number; status: string; present: number; name: string; level: number; km: number | null; uni_short: string | null; year_label: string };

const SELECT = `
  SELECT s.*, u.name AS uni_name, u.short AS uni_short,
    l.date AS last_date, l.type AS last_type, l.title AS last_title, l.note AS last_note,
    (SELECT MAX(score) FROM signals WHERE student_id = s.id) AS best_score
  FROM students s
  LEFT JOIN universities u ON u.id = s.uni_id
  LEFT JOIN signals l ON l.id = (SELECT id FROM signals WHERE student_id = s.id AND type <> 'notatka' ORDER BY date DESC, id DESC LIMIT 1)`;

type Raw = Omit<StudentRow, "status" | "stay" | "potential">;

function enrich(r: Raw): StudentRow {
  const st = stay(r.km);
  return {
    ...r,
    status: daysSince(r.last_date) <= 90 ? "Aktywny" : "Stygnie",
    stay: st,
    potential: STAGE_P[Math.min(Math.max(r.level, 1), 6) - 1] * st.f,
  };
}

export function getStudents(): StudentRow[] {
  return (db().prepare(`${SELECT} ORDER BY s.level DESC, s.name`).all() as Raw[]).map(enrich);
}

export function getStudent(id: number): StudentRow | undefined {
  const r = db().prepare(`${SELECT} WHERE s.id = ?`).get(id) as Raw | undefined;
  return r && enrich(r);
}

export function getStudentByToken(token: string): StudentRow | undefined {
  const r = db().prepare(`${SELECT} WHERE s.token = ?`).get(token) as Raw | undefined;
  return r && enrich(r);
}

export function getStudentByMentorToken(token: string): StudentRow | undefined {
  const r = db().prepare(`${SELECT} WHERE s.mentor_token = ?`).get(token) as Raw | undefined;
  return r && enrich(r);
}

export function getSignals(studentId: number): Signal[] {
  return db().prepare("SELECT * FROM signals WHERE student_id = ? ORDER BY date DESC, id DESC").all(studentId) as Signal[];
}

export function getUnis(): Uni[] {
  return db().prepare("SELECT * FROM universities ORDER BY rowid").all() as Uni[];
}

export function getEvents(): EventRow[] {
  return db()
    .prepare(`SELECT e.*,
      (SELECT COUNT(*) FROM guests WHERE event_id = e.id AND status = 'going') AS going,
      (SELECT COUNT(*) FROM guests WHERE event_id = e.id) AS total,
      (SELECT COUNT(*) FROM guests WHERE event_id = e.id AND present = 1) AS present
      FROM events e ORDER BY e.date, e.id`)
    .all() as EventRow[];
}

export function getEvent(id: number): EventRow | undefined {
  return getEvents().find((e) => e.id === id);
}

export function getGuests(eventId: number): Guest[] {
  return db()
    .prepare(`SELECT g.*, s.name, s.level, s.km, s.year_label, u.short AS uni_short FROM guests g
      JOIN students s ON s.id = g.student_id LEFT JOIN universities u ON u.id = s.uni_id
      WHERE g.event_id = ? ORDER BY g.present DESC, s.km IS NULL, s.km, s.name`)
    .all(eventId) as Guest[];
}

export function getStudentGuests(studentId: number): { event_id: number; status: string; present: number }[] {
  return db().prepare("SELECT event_id, status, present FROM guests WHERE student_id = ?").all(studentId) as { event_id: number; status: string; present: number }[];
}

export function upcoming(events = getEvents()): EventRow[] {
  const t = today();
  return events.filter((e) => e.date >= t);
}

/** Odległość „po mapie” między miejscowością rodzinną a miejscem wydarzenia (w przybliżeniu w km). */
export function kmBetween(home: string, place: string): number | null {
  const a = PLACES[home];
  const b = PLACES[place];
  if (!a || !b) return null;
  return Math.round(Math.hypot(a.x - b.x, a.y - b.y) / 2.8);
}

/** Wydarzenia, które przeniosą studenta dalej, najbliższe jego domu na początku. */
export function eventsFor(s: Pick<Student, "level" | "home" | "km" | "uni_id">, events = upcoming()): (EventRow & { near: number | null })[] {
  return events
    .filter((e) => (EVENT_TYPES[e.type].level >= s.level || e.type === "region") && (e.type !== "projekt" || e.uni_id === s.uni_id))
    .map((e) => ({ ...e, near: kmBetween(s.home, e.place) ?? (e.place === "Trębaczew" ? s.km : null) }))
    .sort((a, b) => {
      const ra = EVENT_TYPES[a.type].level === s.level + 1 ? 0 : 1;
      const rb = EVENT_TYPES[b.type].level === s.level + 1 ? 0 : 1;
      return ra - rb || a.date.localeCompare(b.date);
    });
}

/* ---------- Dziś do ruszenia: lista liczona z danych, bez ręcznych zadań ---------- */

export type TodayItem = {
  s: StudentRow; kind: "odpisz" | "oferta" | "stygnie" | "zapros"; reason: string; todo: string; invite?: EventRow; score: number;
};

export function getToday(limit = 6): TodayItem[] {
  const t = today();
  const students = getStudents();
  const events = upcoming();
  const invited = new Set((db().prepare("SELECT event_id || ':' || student_id AS k FROM guests").all() as { k: string }[]).map((r) => r.k));
  const nextFor = (s: StudentRow) => {
    const free = events.filter((e) => !invited.has(`${e.id}:${s.id}`) && (e.type !== "projekt" || e.uni_id === s.uni_id));
    const region = free.find((e) => e.type === "region" && (s.km ?? 999) <= 50);
    const step = free.find((e) => EVENT_TYPES[e.type].level === s.level + 1);
    return s.status === "Stygnie" ? region ?? step : step;
  };

  const items: TodayItem[] = [];
  for (const s of students) {
    if (s.snooze_until && s.snooze_until > t) continue;
    if (s.level >= 6) continue;
    const local = 0.5 + s.stay.f / 2;
    if (s.last_type === "kontakt" && daysSince(s.last_date) <= 21) {
      items.push({ s, kind: "odpisz", reason: `Napisał(a) sam(a) ${ago(s.last_date)}: ${s.last_note || s.last_title}`, todo: "Odpowiedz i zaproponuj konkretny termin.", score: 100 * local });
    } else if (s.level === 4 && s.status === "Aktywny") {
      items.push({ s, kind: "oferta", reason: `Robi projekt lub pracę z Warty. Dyplom ${s.grad_year ?? "wkrótce"}.`, todo: STAGES[3].hr, score: 85 * local });
    } else if (s.level === 3 && (s.best_score ?? 0) >= 4 && s.status === "Aktywny") {
      items.push({ s, kind: "oferta", reason: `Ocena opiekuna ${s.best_score}/5 po praktyce.`, todo: STAGES[2].hr, score: 80 * local });
    } else if (s.status === "Stygnie" && s.level >= 2) {
      const ev = nextFor(s);
      items.push({ s, kind: "stygnie", reason: `Cisza od ${Math.round(daysSince(s.last_date) / 30)} mies. po: ${s.last_title?.toLowerCase()}.`, todo: ev ? "Zaproś na najbliższe spotkanie." : "Zadzwoń i zapytaj o plany.", invite: ev, score: 70 * local });
    } else if (s.level <= 2) {
      const ev = nextFor(s);
      if (ev) items.push({ s, kind: "zapros", reason: s.level === 1 ? "Zna Wartę tylko z kodu QR." : "Był w zakładzie, nie ma jeszcze praktyki.", todo: STAGES[s.level - 1].hr, invite: ev, score: (s.status === "Stygnie" ? 55 : 40) * local });
    }
  }
  return items.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function getUniByToken(token: string): Uni | undefined {
  return db().prepare("SELECT * FROM universities WHERE token = ?").get(token) as Uni | undefined;
}

/** Uczelnie partnerskie z liczbą studentów w programie i wskazań koordynatora. */
export function getUniStats(): (Uni & { students: number; tasks: number; picks: number })[] {
  return db()
    .prepare(`SELECT u.*,
      (SELECT COUNT(*) FROM students WHERE uni_id = u.id) AS students,
      (SELECT COUNT(*) FROM events WHERE uni_id = u.id) AS tasks,
      (SELECT COUNT(*) FROM guests g JOIN events e ON e.id = g.event_id WHERE e.uni_id = u.id AND g.present = 1) AS picks
      FROM universities u WHERE u.token IS NOT NULL ORDER BY u.rowid`)
    .all() as (Uni & { students: number; tasks: number; picks: number })[];
}
