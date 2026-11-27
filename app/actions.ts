"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { SCHOLAR_STAGES, SIGNAL_TYPES, levelName } from "@/lib/constants";
import { PLANT, distanceKm } from "@/lib/places";
import { addDays, today } from "@/lib/format";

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

function logSignal(studentId: number, type: string, title: string, note = "", date = today(), author = AUTHOR, place: string | null = null) {
  db()
    .prepare("INSERT INTO signals (student_id, type, title, note, date, author, place) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(studentId, type, title, note, date, author, place ?? defaultPlace(type, studentId));
}

type PlaceRow = { name: string; lat: number; lon: number };
function findPlace(name: string): PlaceRow | undefined {
  return name ? (db().prepare("SELECT * FROM places WHERE name = ? COLLATE NOCASE").get(name.trim()) as PlaceRow | undefined) : undefined;
}
/** Nazwa miejsca w zapisie z bazy (ujednolicona wielkość liter), albo tekst jak wpisano. */
function placeName(name: string): string {
  return findPlace(name)?.name ?? name.trim();
}
function kmFromPlant(name: string): number | null {
  const p = findPlace(name);
  const plant = findPlace(PLANT);
  return p && plant ? distanceKm(p, plant) : null;
}
/** Gdzie zwykle zdarza się dany sygnał: w zakładzie, na uczelni albo w miejscowości rodzinnej. */
function defaultPlace(type: string, studentId: number): string | null {
  if (["wizyta", "praktyka", "ocena"].includes(type)) return PLANT;
  if (["poziom", "krok"].includes(type)) return null;
  const s = db()
    .prepare("SELECT s.home, u.city FROM students s LEFT JOIN universities u ON u.id = s.uni_id WHERE s.id = ?")
    .get(studentId) as { home: string; city: string | null } | undefined;
  if (!s) return null;
  if (["targi", "projekt", "temat"].includes(type)) return s.city || s.home || null;
  return s.home || s.city || null;
}

function setLevelInternal(studentId: number, level: number, note = "") {
  const lv = Math.min(Math.max(level, 1), 6);
  const cur = db().prepare("SELECT level FROM students WHERE id = ?").get(studentId) as { level: number } | undefined;
  if (!cur || cur.level === lv) return;
  db().prepare("UPDATE students SET level = ? WHERE id = ?").run(lv, studentId);
  logSignal(studentId, "poziom", `${lv > cur.level ? "Przeniesiony" : "Cofnięty"} na poziom ${lv}: ${levelName(lv)}`, note);
}

/* ---------- Studenci ---------- */

function studentFields(fd: FormData) {
  return {
    name: must(fd, "name"),
    field: str(fd, "field"),
    uni_id: str(fd, "uni_id") || null,
    year: str(fd, "year"),
    km: int(fd, "km"),
    home: placeName(str(fd, "home")),
    mentor: str(fd, "mentor"),
    grad_year: int(fd, "grad_year"),
    email: str(fd, "email"),
    phone: str(fd, "phone"),
    interests: str(fd, "interests"),
    preferred_contact: str(fd, "preferred_contact"),
    next_step: str(fd, "next_step"),
  };
}

export async function addStudent(fd: FormData) {
  const f = studentFields(fd);
  if (f.km === null) f.km = kmFromPlant(f.home);
  const level = Math.min(Math.max(int(fd, "level") ?? 1, 1), 6);
  const consent = str(fd, "consent") ? today() : null;
  const r = db()
    .prepare(`INSERT INTO students (name, field, uni_id, year, km, home, mentor, level, next_step, grad_year, email, phone, interests, preferred_contact, consent_date, created_at)
      VALUES (@name, @field, @uni_id, @year, @km, @home, @mentor, @level, @next_step, @grad_year, @email, @phone, @interests, @preferred_contact, @consent, @created)`)
    .run({ ...f, level, consent, created: today() });
  const sid = Number(r.lastInsertRowid);
  const type = str(fd, "signal_type") || "kontakt";
  logSignal(sid, type, SIGNAL_TYPES[type]?.title ?? "Pierwszy kontakt", str(fd, "signal_note") || "Dodany do Indeksu.", today(), AUTHOR, placeName(str(fd, "signal_place")) || null);
  done();
  redirect(`/studenci/${sid}`);
}

export async function updateStudent(fd: FormData) {
  const sid = id(fd);
  const f = studentFields(fd);
  if (f.km === null) f.km = kmFromPlant(f.home);
  db()
    .prepare(`UPDATE students SET name=@name, field=@field, uni_id=@uni_id, year=@year, km=@km, home=@home, mentor=@mentor, grad_year=@grad_year,
      email=@email, phone=@phone, interests=@interests, preferred_contact=@preferred_contact WHERE id=@id`)
    .run({ ...f, id: sid });
  const consent = str(fd, "consent");
  db().prepare("UPDATE students SET consent_date = CASE WHEN ? = '' THEN NULL ELSE COALESCE(consent_date, ?) END WHERE id = ?").run(consent, today(), sid);
  done();
}

export async function deleteStudent(fd: FormData) {
  db().prepare("DELETE FROM students WHERE id = ?").run(id(fd));
  done();
  redirect("/studenci");
}

export async function setLevel(fd: FormData) {
  setLevelInternal(id(fd), id(fd, "level"));
  done();
}

export async function addSignal(fd: FormData) {
  const sid = id(fd, "student_id");
  const type = str(fd, "type") || "kontakt";
  const title = str(fd, "title") || SIGNAL_TYPES[type]?.title || "Sygnał";
  logSignal(sid, type, title, str(fd, "note"), str(fd, "date") || today(), AUTHOR, placeName(str(fd, "place")) || null);
  done();
}

export async function deleteSignal(fd: FormData) {
  db().prepare("DELETE FROM signals WHERE id = ?").run(id(fd));
  done();
}

export async function updateNextStep(fd: FormData) {
  db().prepare("UPDATE students SET next_step = ? WHERE id = ?").run(str(fd, "next_step"), id(fd));
  done();
}

export async function completeNextStep(fd: FormData) {
  const sid = id(fd);
  const s = db().prepare("SELECT next_step FROM students WHERE id = ?").get(sid) as { next_step: string } | undefined;
  if (s?.next_step) {
    logSignal(sid, "krok", "Wykonano następny krok", s.next_step);
    db().prepare("UPDATE students SET next_step = '' WHERE id = ?").run(sid);
    db().prepare("UPDATE todos SET done = 1 WHERE student_id = ? AND done = 0").run(sid);
  }
  done();
}

export async function remindLater(fd: FormData) {
  const sid = id(fd);
  const s = db().prepare("SELECT name, next_step FROM students WHERE id = ?").get(sid) as { name: string; next_step: string } | undefined;
  if (s) {
    db()
      .prepare("INSERT INTO todos (title, why, due, href, student_id) VALUES (?, ?, ?, ?, ?)")
      .run(`Wróć do: ${s.name}`, s.next_step, addDays(today(), 14), `/studenci/${sid}`, sid);
  }
  done();
}

export async function addNote(fd: FormData) {
  const text = str(fd, "text");
  if (text) db().prepare("INSERT INTO notes (student_id, text, author, date) VALUES (?, ?, ?, ?)").run(id(fd, "student_id"), text, str(fd, "author") || AUTHOR, today());
  done();
}

export async function deleteNote(fd: FormData) {
  db().prepare("DELETE FROM notes WHERE id = ?").run(id(fd));
  done();
}

/* ---------- Zadania na pulpicie ---------- */

export async function addTodo(fd: FormData) {
  const sid = int(fd, "student_id");
  db()
    .prepare("INSERT INTO todos (title, why, due, href, student_id) VALUES (?, ?, ?, ?, ?)")
    .run(must(fd, "title"), str(fd, "why"), str(fd, "due") || null, sid ? `/studenci/${sid}` : "", sid);
  done();
}

export async function toggleTodo(fd: FormData) {
  db().prepare("UPDATE todos SET done = 1 - done WHERE id = ?").run(id(fd));
  done();
}

export async function deleteTodo(fd: FormData) {
  db().prepare("DELETE FROM todos WHERE id = ?").run(id(fd));
  done();
}

/* ---------- Wydarzenia ---------- */

export async function addEvent(fd: FormData) {
  const place = findPlace(must(fd, "place"))?.name;
  if (!place) throw new Error("Nieznane miejsce. Dodaj je najpierw w Planowaniu wyjazdów.");
  const r = db()
    .prepare(`INSERT INTO events (type, title, place, date, time, capacity, gains, signal, invite, agenda, transport)
      VALUES (@type, @title, @place, @date, @time, @capacity, @gains, @signal, @invite, @agenda, @transport)`)
    .run({
      type: str(fd, "type") || "zaklad", title: must(fd, "title"), place, date: must(fd, "date"), time: str(fd, "time"), capacity: int(fd, "capacity"),
      gains: str(fd, "gains"), signal: str(fd, "signal"), invite: str(fd, "invite"), agenda: str(fd, "agenda"), transport: str(fd, "transport"),
    });
  done();
  redirect(`/wydarzenia/${r.lastInsertRowid}`);
}

export async function deleteEvent(fd: FormData) {
  db().prepare("DELETE FROM events WHERE id = ?").run(id(fd));
  done();
  redirect("/wydarzenia");
}

export async function addGuest(fd: FormData) {
  const eventId = id(fd, "event_id");
  const sid = int(fd, "student_id");
  let name = str(fd, "name");
  let uni = str(fd, "uni");
  if (sid) {
    const s = db().prepare("SELECT s.name, u.name AS uni FROM students s LEFT JOIN universities u ON u.id = s.uni_id WHERE s.id = ?").get(sid) as { name: string; uni: string | null } | undefined;
    if (!s) throw new Error("Nie ma takiego studenta");
    name = s.name;
    uni = s.uni ?? "";
    const exists = db().prepare("SELECT 1 FROM guests WHERE event_id = ? AND student_id = ?").get(eventId, sid);
    if (exists) return done();
  }
  if (!name) throw new Error("Podaj osobę");
  db().prepare("INSERT INTO guests (event_id, student_id, name, uni, ride, status) VALUES (?, ?, ?, ?, ?, ?)").run(eventId, sid, name, uni, str(fd, "ride"), str(fd, "status") || "waiting");
  done();
}

export async function inviteFromIndex(fd: FormData) {
  const eventId = id(fd, "event_id");
  db()
    .prepare(`INSERT INTO guests (event_id, student_id, name, uni, status)
      SELECT ?, s.id, s.name, COALESCE(u.name, ''), 'waiting' FROM students s LEFT JOIN universities u ON u.id = s.uni_id
      WHERE s.level = 1 AND s.id NOT IN (SELECT student_id FROM guests WHERE event_id = ? AND student_id IS NOT NULL)`)
    .run(eventId, eventId);
  done();
}

export async function setGuestStatus(fd: FormData) {
  const status = must(fd, "status");
  if (!["going", "waiting", "declined"].includes(status)) throw new Error("Zły status");
  db().prepare("UPDATE guests SET status = ? WHERE id = ?").run(status, id(fd));
  done();
}

export async function remindGuest(fd: FormData) {
  db().prepare("UPDATE guests SET reminded = 1 WHERE id = ?").run(id(fd));
  done();
}

export async function deleteGuest(fd: FormData) {
  db().prepare("DELETE FROM guests WHERE id = ?").run(id(fd));
  done();
}

const PRESENCE: Record<string, { type: string; level: number }> = {
  zaklad: { type: "wizyta", level: 2 },
  uczelnia: { type: "targi", level: 1 },
  region: { type: "kontakt", level: 1 },
  szkola: { type: "szkola", level: 1 },
};

export async function togglePresent(fd: FormData) {
  const gid = id(fd);
  const g = db()
    .prepare("SELECT g.*, e.type AS etype, e.title AS etitle, e.date AS edate, e.place AS eplace FROM guests g JOIN events e ON e.id = g.event_id WHERE g.id = ?")
    .get(gid) as { present: number; student_id: number | null; etype: string; etitle: string; edate: string; eplace: string } | undefined;
  if (!g) return done();
  const present = g.present ? 0 : 1;
  db().prepare("UPDATE guests SET present = ?, status = 'going' WHERE id = ?").run(present, gid);
  if (present && g.student_id) {
    const p = PRESENCE[g.etype] ?? PRESENCE.region;
    logSignal(g.student_id, p.type, g.etitle, "Obecność potwierdzona na wydarzeniu.", g.edate <= today() ? g.edate : today(), AUTHOR, g.eplace);
    const cur = db().prepare("SELECT level FROM students WHERE id = ?").get(g.student_id) as { level: number };
    if (cur.level < p.level) setLevelInternal(g.student_id, p.level, `Po wydarzeniu: ${g.etitle}`);
  }
  done();
}

/* ---------- Uczelnie ---------- */

export async function addUni(fd: FormData) {
  const name = must(fd, "name");
  const short = str(fd, "short") || name.split(/\s+/).map((w) => w[0]).join("").toUpperCase();
  const uid = (str(fd, "short") || name).toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || `u${Date.now()}`;
  db()
    .prepare("INSERT OR IGNORE INTO universities (id, name, short, fields, status, active, contact, city) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run(uid, name, short, str(fd, "fields"), str(fd, "status") || "Nowy kontakt", str(fd, "active") ? 1 : 0, str(fd, "contact"), placeName(str(fd, "city")) || null);
  done();
}

export async function updateUni(fd: FormData) {
  db()
    .prepare("UPDATE universities SET fields = ?, status = ?, contact = ?, active = ?, city = ? WHERE id = ?")
    .run(str(fd, "fields"), str(fd, "status"), str(fd, "contact"), str(fd, "active") ? 1 : 0, placeName(str(fd, "city")) || null, must(fd, "id"));
  done();
}

export async function addUniTask(fd: FormData) {
  db()
    .prepare("INSERT INTO uni_tasks (uni_id, kind, title, course, period, apps, picked_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run(str(fd, "uni_id") || null, str(fd, "kind") || "Zadanie projektowe", must(fd, "title"), str(fd, "course"), str(fd, "period"), str(fd, "apps"), int(fd, "picked_id"), str(fd, "status") || "Szkic");
  done();
}

export async function updateUniTask(fd: FormData) {
  const tid = id(fd);
  const picked = int(fd, "picked_id");
  const status = str(fd, "status") || "Szkic";
  const before = db().prepare("SELECT picked_id, title, kind FROM uni_tasks WHERE id = ?").get(tid) as { picked_id: number | null; title: string; kind: string } | undefined;
  db().prepare("UPDATE uni_tasks SET status = ?, apps = ?, picked_id = ? WHERE id = ?").run(status, str(fd, "apps"), picked, tid);
  if (before && picked && picked !== before.picked_id) {
    logSignal(picked, before.kind.startsWith("Temat") ? "temat" : "projekt", `Wskazany przez prowadzącego: ${before.kind.toLowerCase()}`, before.title);
  }
  done();
}

export async function deleteUniTask(fd: FormData) {
  db().prepare("DELETE FROM uni_tasks WHERE id = ?").run(id(fd));
  done();
}

/* ---------- Stypendia ---------- */

export async function scholarshipNext(fd: FormData) {
  const sid = id(fd, "student_id");
  const cur = db().prepare("SELECT stage FROM scholarships WHERE student_id = ?").get(sid) as { stage: number } | undefined;
  const stage = Math.min((cur?.stage ?? 0) + 1, 3);
  db().prepare("INSERT INTO scholarships (student_id, stage) VALUES (?, ?) ON CONFLICT(student_id) DO UPDATE SET stage = excluded.stage").run(sid, stage);
  logSignal(sid, stage === 3 ? "ocena" : "krok", `Stypendium: ${SCHOLAR_STAGES[stage].toLowerCase()}`);
  if (stage === 3) setLevelInternal(sid, 5, "Umowa stypendialna podpisana.");
  done();
}

export async function updateScholarship(fd: FormData) {
  db()
    .prepare("UPDATE scholarships SET amount = ?, years = ?, start = ? WHERE student_id = ?")
    .run(str(fd, "amount"), str(fd, "years"), str(fd, "start"), id(fd, "student_id"));
  done();
}

export async function cancelScholarship(fd: FormData) {
  db().prepare("DELETE FROM scholarships WHERE student_id = ?").run(id(fd, "student_id"));
  done();
}

/* ---------- Miejsca ---------- */

export async function addPlace(fd: FormData) {
  const name = must(fd, "name");
  const lat = Number(str(fd, "lat").replace(",", "."));
  const lon = Number(str(fd, "lon").replace(",", "."));
  if (!(lat >= 49 && lat <= 55 && lon >= 14 && lon <= 24.2)) throw new Error("Współrzędne poza Polską");
  db().prepare("INSERT INTO places (name, lat, lon) VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET lat = excluded.lat, lon = excluded.lon").run(name, lat, lon);
  done();
}

/* ---------- Publiczny zapis (formularz dla studentów, np. z kodu QR) ---------- */

const SIGNUP_TYPE: Record<string, string> = { zaklad: "kontakt", uczelnia: "targi", szkola: "szkola", region: "kontakt" };

export async function publicSignup(fd: FormData) {
  if (str(fd, "website")) redirect("/zapis/dziekujemy"); // pole-pułapka na boty
  if (!str(fd, "consent")) throw new Error("Bez zgody nie możemy zapisać danych.");
  const name = must(fd, "name");
  const eventId = int(fd, "event_id");
  const ev = eventId
    ? (db().prepare("SELECT id, title, place, type FROM events WHERE id = ?").get(eventId) as { id: number; title: string; place: string; type: string } | undefined)
    : undefined;
  const email = str(fd, "email").toLowerCase();
  const home = placeName(str(fd, "home"));
  const uniId = str(fd, "uni_id") || null;
  const uniOther = str(fd, "uni_other");
  const field = [str(fd, "field"), uniOther && !uniId ? `(${uniOther})` : ""].filter(Boolean).join(" ");

  const existing = email ? (db().prepare("SELECT id FROM students WHERE lower(email) = ?").get(email) as { id: number } | undefined) : undefined;
  let sid: number;
  if (existing) {
    sid = existing.id;
  } else {
    const r = db()
      .prepare(`INSERT INTO students (name, field, uni_id, year, km, home, mentor, level, next_step, email, phone, interests, consent_date, created_at)
        VALUES (?, ?, ?, ?, ?, ?, '', 1, ?, ?, ?, ?, ?, ?)`)
      .run(name, field, uniId, str(fd, "year"), kmFromPlant(home), home, "Nowy zapis przez formularz. Odezwij się w tym tygodniu.",
        email, str(fd, "phone"), str(fd, "interests"), today(), today());
    sid = Number(r.lastInsertRowid);
  }
  logSignal(sid, ev ? SIGNUP_TYPE[ev.type] ?? "kontakt" : "kontakt", ev ? `Zapis przez formularz: ${ev.title}` : "Zapis przez formularz",
    str(fd, "interests"), today(), "formularz", ev?.place ?? (home || null));
  if (ev) {
    const has = db().prepare("SELECT 1 FROM guests WHERE event_id = ? AND student_id = ?").get(ev.id, sid);
    if (!has) {
      const u = uniId ? (db().prepare("SELECT name FROM universities WHERE id = ?").get(uniId) as { name: string } | undefined)?.name : uniOther;
      db().prepare("INSERT INTO guests (event_id, student_id, name, uni, ride, status) VALUES (?, ?, ?, ?, ?, 'going')").run(ev.id, sid, name, u ?? "", str(fd, "ride"));
    }
  }
  db()
    .prepare("INSERT INTO todos (title, why, due, href, student_id) VALUES (?, ?, ?, ?, ?)")
    .run(`Odezwij się: ${name}`, ev ? `Zapisał(a) się na: ${ev.title}` : "Nowy zapis przez formularz.", addDays(today(), 3), `/studenci/${sid}`, sid);
  done();
  redirect("/zapis/dziekujemy");
}
