"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, newToken } from "@/lib/db";
import { EVENT_TYPES, HOME_OTHER, PLACES, SIGNAL_TYPES, STUDY_YEARS, stageName } from "@/lib/constants";
import { academicYear, addDays, today } from "@/lib/format";

const AUTHOR = "Dominika";

function str(fd: FormData, k: string): string {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
}
function int(fd: FormData, k: string): number | null {
  const v = str(fd, k);
  if (!v) return null;
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
}
function must(fd: FormData, k: string): string {
  const v = str(fd, k);
  if (!v) throw new Error(`Brak pola: ${k}`);
  return v;
}
function id(fd: FormData, k = "id"): number {
  const n = int(fd, k);
  if (n === null) throw new Error(`Brak identyfikatora: ${k}`);
  return n;
}
function done() {
  revalidatePath("/", "layout");
}

function logSignal(studentId: number, type: string, title: string, note = "", opts: { date?: string; author?: string; score?: number | null; eventId?: number | null } = {}) {
  db()
    .prepare("INSERT INTO signals (student_id, event_id, type, title, note, score, date, author) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run(studentId, opts.eventId ?? null, type, title, note, opts.score ?? null, opts.date ?? today(), opts.author ?? AUTHOR);
}

/** Przenosi na etap tylko w górę (chyba że force), zmiana zostaje w historii. */
function moveTo(studentId: number, level: number, note = "", force = false) {
  const lv = Math.min(Math.max(level, 1), 6);
  const cur = db().prepare("SELECT level FROM students WHERE id = ?").get(studentId) as { level: number } | undefined;
  if (!cur || cur.level === lv || (!force && lv < cur.level)) return;
  db().prepare("UPDATE students SET level = ? WHERE id = ?").run(lv, studentId);
  logSignal(studentId, "poziom", `${lv > cur.level ? "Etap" : "Cofnięty na etap"} ${lv}: ${stageName(lv)}`, note);
}

/** Miejscowość z formularza → (nazwa, km). */
function homeKm(fd: FormData): { home: string; km: number | null } {
  const home = str(fd, "home");
  const km = int(fd, "km");
  if (PLACES[home]) return { home, km: km ?? PLACES[home].km };
  if (HOME_OTHER[home] != null) return { home: str(fd, "home_name") || home, km: km ?? HOME_OTHER[home] };
  return { home, km };
}

function gradFrom(fd: FormData): { year_label: string; grad_year: number | null } {
  const y = STUDY_YEARS.find(([, short]) => short === str(fd, "year"));
  if (!y) return { year_label: str(fd, "year"), grad_year: int(fd, "grad_year") };
  return { year_label: y[1], grad_year: int(fd, "grad_year") ?? academicYear() + y[2] };
}

function createStudent(fd: FormData, author: string): number {
  const { home, km } = homeKm(fd);
  const { year_label, grad_year } = gradFrom(fd);
  const r = db()
    .prepare(`INSERT INTO students (token, mentor_token, name, uni_id, field, year_label, grad_year, home, km, email, phone, level, consent_date, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`)
    .run(newToken(), newToken(), must(fd, "name"), str(fd, "uni_id") || null, str(fd, "field"), year_label, grad_year, home, km,
      str(fd, "email"), str(fd, "phone"), str(fd, "consent") ? today() : null, today());
  const sid = Number(r.lastInsertRowid);
  if (author === "formularz") logSignal(sid, "zapis", SIGNAL_TYPES.zapis.title, "", { author });
  return sid;
}

/** Obecność na wydarzeniu: sygnał powiązany z wydarzeniem i przejście na etap wydarzenia. */
function markPresent(eventId: number, studentId: number, note = "", author = AUTHOR) {
  const e = db().prepare("SELECT * FROM events WHERE id = ?").get(eventId) as { type: string; title: string; date: string } | undefined;
  if (!e) return;
  const t = EVENT_TYPES[e.type];
  db().prepare("UPDATE guests SET present = 1, status = 'going' WHERE event_id = ? AND student_id = ?").run(eventId, studentId);
  const has = db().prepare("SELECT 1 FROM signals WHERE event_id = ? AND student_id = ? AND type <> 'poziom'").get(eventId, studentId);
  if (!has) logSignal(studentId, t.signal, e.type === "projekt" ? "Wskazany przez koordynatora uczelni" : e.title, note || `${t.present}: ${e.title}`, { eventId, author, date: e.date <= today() ? e.date : today() });
  moveTo(studentId, t.level, `Po wydarzeniu: ${e.title}`);
}

/* ---------- Strony publiczne: zapis, ścieżka studenta, ocena opiekuna ---------- */

export async function register(fd: FormData) {
  if (!str(fd, "consent")) throw new Error("Bez zgody nie możemy zapisać danych.");
  const sid = createStudent(fd, "formularz");
  const eventId = int(fd, "event_id");
  if (eventId) {
    const e = db().prepare("SELECT date, type FROM events WHERE id = ?").get(eventId) as { date: string; type: string } | undefined;
    if (e) {
      db().prepare("INSERT OR IGNORE INTO guests (event_id, student_id, status) VALUES (?, ?, 'going')").run(eventId, sid);
      // Zapis w dniu spotkania (np. kod QR na stoisku) od razu potwierdza obecność.
      // Przy praktykach i zadaniach z uczelnią zapis to tylko zgłoszenie: ocenia opiekun albo koordynator.
      if (e.date <= today() && EVENT_TYPES[e.type].level <= 2) markPresent(eventId, sid);
    }
  }
  const { token } = db().prepare("SELECT token FROM students WHERE id = ?").get(sid) as { token: string };
  done();
  redirect(`/moja/${token}?nowy=1`);
}

export async function rsvp(fd: FormData) {
  const token = must(fd, "token");
  const s = db().prepare("SELECT id FROM students WHERE token = ?").get(token) as { id: number } | undefined;
  if (!s) throw new Error("Nie znaleziono");
  const eventId = id(fd, "event_id");
  db().prepare("INSERT INTO guests (event_id, student_id, status) VALUES (?, ?, 'going') ON CONFLICT(event_id, student_id) DO UPDATE SET status = 'going'").run(eventId, s.id);
  done();
}

export async function forgetMe(fd: FormData) {
  db().prepare("DELETE FROM students WHERE token = ?").run(must(fd, "token"));
  done();
  redirect("/zapis?usunieto=1");
}

export async function rate(fd: FormData) {
  const s = db().prepare("SELECT id, level FROM students WHERE mentor_token = ?").get(must(fd, "token")) as { id: number; level: number } | undefined;
  if (!s) throw new Error("Nie znaleziono");
  const score = Math.min(Math.max(id(fd, "score"), 1), 5);
  const who = str(fd, "who") || "opiekun praktyki";
  logSignal(s.id, "ocena", `Ocena opiekuna po praktyce: ${score}/5`, str(fd, "note"), { score, author: who });
  if (s.level < 3) moveTo(s.id, 3, "Praktyka oceniona przez opiekuna.");
  done();
  redirect(`/ocena/${str(fd, "token")}?ok=${score}`);
}

/** Koordynator uczelni wskazuje najlepszych z zadania projektowego: to pierwsza selekcja, zanim zajmą się nimi kadry. */
export async function coordinatorPick(fd: FormData) {
  const u = db().prepare("SELECT id, coordinator FROM universities WHERE token = ?").get(must(fd, "token")) as { id: string; coordinator: string } | undefined;
  if (!u) throw new Error("Nie znaleziono");
  const g = db().prepare("SELECT g.event_id, g.student_id, g.present FROM guests g JOIN events e ON e.id = g.event_id WHERE g.id = ? AND e.uni_id = ?").get(id(fd), u.id) as
    { event_id: number; student_id: number; present: number } | undefined;
  if (!g) throw new Error("Nie ma takiego uczestnika");
  if (!g.present) markPresent(g.event_id, g.student_id, str(fd, "note"), u.coordinator.split(",")[0] || "koordynator uczelni");
  done();
}

/* ---------- Panel: studenci ---------- */

export async function addStudent(fd: FormData) {
  const sid = createStudent(fd, AUTHOR);
  const type = str(fd, "signal_type") || "targi";
  logSignal(sid, type, SIGNAL_TYPES[type]?.title ?? "Pierwszy kontakt", str(fd, "signal_note") || "Dodany ręcznie przez kadry.");
  done();
  redirect(`/studenci/${sid}`);
}

export async function updateStudent(fd: FormData) {
  const sid = id(fd);
  const { home, km } = homeKm(fd);
  const { year_label, grad_year } = gradFrom(fd);
  db()
    .prepare("UPDATE students SET name=?, uni_id=?, field=?, year_label=?, grad_year=?, home=?, km=?, email=?, phone=?, mentor=? WHERE id=?")
    .run(must(fd, "name"), str(fd, "uni_id") || null, str(fd, "field"), year_label, grad_year, home, km, str(fd, "email"), str(fd, "phone"), str(fd, "mentor"), sid);
  done();
}

export async function deleteStudent(fd: FormData) {
  // Kaskada usuwa sygnały i miejsca na listach gości: nic z danych osoby nie zostaje.
  db().prepare("DELETE FROM students WHERE id = ?").run(id(fd));
  done();
  redirect("/sciezka");
}

export async function setLevel(fd: FormData) {
  const cur = db().prepare("SELECT level FROM students WHERE id = ?").get(id(fd)) as { level: number } | undefined;
  moveTo(id(fd), id(fd, "level"), str(fd, "note"), true);
  if (cur && cur.level < 5 && id(fd, "level") === 5) logSignal(id(fd), "stypendium", SIGNAL_TYPES.stypendium.title, str(fd, "note"));
  done();
}

export async function addSignal(fd: FormData) {
  const sid = id(fd, "student_id");
  const type = str(fd, "type") || "notatka";
  const note = str(fd, "note");
  const title = str(fd, "title") || (type === "notatka" ? note.slice(0, 80) || "Notatka" : SIGNAL_TYPES[type]?.title || "Sygnał");
  logSignal(sid, type, title, type === "notatka" && !str(fd, "title") ? (note.length > 80 ? note : "") : note, { date: str(fd, "date") || today() });
  done();
}

export async function deleteSignal(fd: FormData) {
  db().prepare("DELETE FROM signals WHERE id = ?").run(id(fd));
  done();
}

/* ---------- Panel: dziś do ruszenia ---------- */

export async function todayDone(fd: FormData) {
  const sid = id(fd);
  logSignal(sid, "krok", str(fd, "todo") || "Kontakt z kadr", str(fd, "note"));
  db().prepare("UPDATE students SET snooze_until = ? WHERE id = ?").run(addDays(today(), 30), sid);
  done();
}

export async function todayLater(fd: FormData) {
  db().prepare("UPDATE students SET snooze_until = ? WHERE id = ?").run(addDays(today(), 14), id(fd));
  done();
}

export async function inviteOne(fd: FormData) {
  const sid = id(fd, "student_id");
  const eventId = id(fd, "event_id");
  const e = db().prepare("SELECT title FROM events WHERE id = ?").get(eventId) as { title: string } | undefined;
  if (!e) throw new Error("Nie ma takiego wydarzenia");
  db().prepare("INSERT OR IGNORE INTO guests (event_id, student_id, status) VALUES (?, ?, 'waiting')").run(eventId, sid);
  logSignal(sid, "krok", `Zaproszony: ${e.title}`, "", { eventId });
  db().prepare("UPDATE students SET snooze_until = ? WHERE id = ?").run(addDays(today(), 14), sid);
  done();
}

/* ---------- Panel: wydarzenia ---------- */

export async function addEvent(fd: FormData) {
  const place = must(fd, "place");
  if (!PLACES[place]) throw new Error("Nieznane miejsce");
  const type = EVENT_TYPES[str(fd, "type")] ? str(fd, "type") : "zaklad";
  const r = db()
    .prepare("INSERT INTO events (type, title, place, date, time, capacity, gains, transport, uni_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run(type, must(fd, "title"), place, must(fd, "date"), str(fd, "time"), int(fd, "capacity"), str(fd, "gains"), str(fd, "transport"), str(fd, "uni_id") || null);
  done();
  redirect(`/wydarzenia/${r.lastInsertRowid}`);
}

export async function deleteEvent(fd: FormData) {
  db().prepare("DELETE FROM events WHERE id = ?").run(id(fd));
  done();
  redirect("/wydarzenia");
}

/** Zaprasza grupę docelową wydarzenia: osoby z etapu tuż przed nim (dla spotkań w regionie: wszystkich do 50 km). */
export async function inviteTarget(fd: FormData) {
  const eventId = id(fd, "event_id");
  const e = db().prepare("SELECT type FROM events WHERE id = ?").get(eventId) as { type: string } | undefined;
  if (!e) throw new Error("Nie ma takiego wydarzenia");
  const lv = EVENT_TYPES[e.type].level;
  const where = e.type === "region" ? "s.km <= 50 AND s.level < 6" : lv === 1 ? "s.level = 1" : "s.level = ?";
  const args = e.type === "region" || lv === 1 ? [] : [lv - 1];
  db().prepare(`INSERT OR IGNORE INTO guests (event_id, student_id, status) SELECT ?, s.id, 'waiting' FROM students s WHERE ${where}`).run(eventId, ...args);
  done();
}

export async function addGuest(fd: FormData) {
  db().prepare("INSERT OR IGNORE INTO guests (event_id, student_id, status) VALUES (?, ?, 'waiting')").run(id(fd, "event_id"), id(fd, "student_id"));
  done();
}

export async function setGuestStatus(fd: FormData) {
  const status = must(fd, "status");
  if (!["going", "waiting", "declined"].includes(status)) throw new Error("Zły status");
  db().prepare("UPDATE guests SET status = ? WHERE id = ?").run(status, id(fd));
  done();
}

export async function togglePresent(fd: FormData) {
  const g = db().prepare("SELECT * FROM guests WHERE id = ?").get(id(fd)) as { event_id: number; student_id: number; present: number } | undefined;
  if (!g) return done();
  if (g.present) {
    // Cofnięcie obecności usuwa sygnał z tego wydarzenia (etap zostaje, można go cofnąć w profilu).
    db().prepare("UPDATE guests SET present = 0 WHERE id = ?").run(id(fd));
    db().prepare("DELETE FROM signals WHERE event_id = ? AND student_id = ? AND type NOT IN ('poziom', 'krok')").run(g.event_id, g.student_id);
  } else {
    markPresent(g.event_id, g.student_id);
  }
  done();
}

export async function deleteGuest(fd: FormData) {
  db().prepare("DELETE FROM guests WHERE id = ?").run(id(fd));
  done();
}
