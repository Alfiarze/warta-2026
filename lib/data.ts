import { db } from "./db";
import { daysSince } from "./format";

export type Uni = { id: string; name: string; short: string; fields: string; status: string; active: number; contact: string; city: string | null };
export type Place = { name: string; lat: number; lon: number };

export type Student = {
  id: number; name: string; field: string; uni_id: string | null; year: string; km: number | null; home: string; mentor: string;
  level: number; next_step: string; grad_year: number | null; email: string; phone: string; interests: string; preferred_contact: string;
  consent_date: string | null; created_at: string;
};

export type StudentRow = Student & {
  uni_name: string | null; uni_short: string | null; uni_city: string | null; last_date: string | null; last_title: string | null; signal_count: number; status: Status;
};

export type Status = "Aktywny" | "Do kontaktu" | "Uśpiony";

export type Signal = { id: number; student_id: number; type: string; title: string; note: string; date: string; author: string; place: string | null };
export type Note = { id: number; student_id: number; text: string; author: string; date: string };
export type Todo = { id: number; title: string; why: string; due: string | null; href: string; student_id: number | null; done: number };
export type EventRow = {
  id: number; type: string; title: string; place: string; date: string; time: string; capacity: number | null; gains: string; signal: string;
  invite: string; agenda: string; transport: string; going: number; total: number;
};
export type Guest = { id: number; event_id: number; student_id: number | null; name: string; uni: string; ride: string; status: string; present: number; reminded: number; level: number | null };
export type UniTask = { id: number; uni_id: string | null; kind: string; title: string; course: string; period: string; apps: string; picked_id: number | null; status: string; uni_short: string | null; picked_name: string | null };
export type Scholarship = { student_id: number; stage: number; amount: string; years: string; start: string };

export function statusOf(level: number, last: string | null): Status {
  if (daysSince(last) <= 90) return "Aktywny";
  return level >= 2 ? "Do kontaktu" : "Uśpiony";
}

const STUDENT_SELECT = `
  SELECT s.*, u.name AS uni_name, u.short AS uni_short, u.city AS uni_city,
    (SELECT date FROM signals WHERE student_id = s.id ORDER BY date DESC, id DESC LIMIT 1) AS last_date,
    (SELECT title FROM signals WHERE student_id = s.id ORDER BY date DESC, id DESC LIMIT 1) AS last_title,
    (SELECT COUNT(*) FROM signals WHERE student_id = s.id) AS signal_count
  FROM students s LEFT JOIN universities u ON u.id = s.uni_id`;

function withStatus(r: Omit<StudentRow, "status">): StudentRow {
  return { ...r, status: statusOf(r.level, r.last_date) };
}

export function getStudents(): StudentRow[] {
  const rows = db().prepare(`${STUDENT_SELECT} ORDER BY last_date DESC NULLS LAST, s.name`).all() as Omit<StudentRow, "status">[];
  return rows.map(withStatus);
}

export function getStudent(id: number): StudentRow | undefined {
  const r = db().prepare(`${STUDENT_SELECT} WHERE s.id = ?`).get(id) as Omit<StudentRow, "status"> | undefined;
  return r && withStatus(r);
}

export function getSignals(studentId: number): Signal[] {
  return db().prepare("SELECT * FROM signals WHERE student_id = ? ORDER BY date DESC, id DESC").all(studentId) as Signal[];
}

export function getNotes(studentId: number): Note[] {
  return db().prepare("SELECT * FROM notes WHERE student_id = ? ORDER BY date DESC, id DESC").all(studentId) as Note[];
}

export function getFeed(limit = 6) {
  return db()
    .prepare(`SELECT g.*, s.name FROM signals g JOIN students s ON s.id = g.student_id ORDER BY g.date DESC, g.id DESC LIMIT ?`)
    .all(limit) as (Signal & { name: string })[];
}

export function getUnis(): Uni[] {
  return db().prepare("SELECT * FROM universities ORDER BY active DESC, name").all() as Uni[];
}

export function getTodos(): Todo[] {
  return db().prepare("SELECT * FROM todos ORDER BY done, due IS NULL, due, id").all() as Todo[];
}

export function getEvents(): EventRow[] {
  return db()
    .prepare(`SELECT e.*,
      (SELECT COUNT(*) FROM guests WHERE event_id = e.id AND status = 'going') AS going,
      (SELECT COUNT(*) FROM guests WHERE event_id = e.id) AS total
      FROM events e ORDER BY e.date, e.id`)
    .all() as EventRow[];
}

export function getEvent(id: number): EventRow | undefined {
  return getEvents().find((e) => e.id === id);
}

export function getGuests(eventId: number): Guest[] {
  return db()
    .prepare(`SELECT g.*, s.level FROM guests g LEFT JOIN students s ON s.id = g.student_id WHERE g.event_id = ? ORDER BY g.present DESC, g.name`)
    .all(eventId) as Guest[];
}

export function getUniTasks(): UniTask[] {
  return db()
    .prepare(`SELECT t.*, u.short AS uni_short, s.name AS picked_name FROM uni_tasks t
      LEFT JOIN universities u ON u.id = t.uni_id LEFT JOIN students s ON s.id = t.picked_id ORDER BY t.id`)
    .all() as UniTask[];
}

export function getScholarships(): Scholarship[] {
  return db().prepare("SELECT * FROM scholarships").all() as Scholarship[];
}

export function getPlaces(): Place[] {
  return db().prepare("SELECT * FROM places ORDER BY name COLLATE NOCASE").all() as Place[];
}

export function getAllSignals(): Signal[] {
  return db().prepare("SELECT * FROM signals").all() as Signal[];
}
