import Database from "better-sqlite3";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { addDays, academicYear, today } from "./format";

const DB_PATH = process.env.WARTA_DB ?? path.join(process.cwd(), "data", "warta.db");
const VERSION = 2;

const SCHEMA = `
CREATE TABLE universities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short TEXT NOT NULL,
  coordinator TEXT NOT NULL DEFAULT '',
  coord_email TEXT NOT NULL DEFAULT '',
  token TEXT UNIQUE
);
CREATE TABLE students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  mentor_token TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  uni_id TEXT REFERENCES universities(id) ON DELETE SET NULL,
  field TEXT NOT NULL DEFAULT '',
  year_label TEXT NOT NULL DEFAULT '',
  grad_year INTEGER,
  home TEXT NOT NULL DEFAULT '',
  km INTEGER,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  mentor TEXT NOT NULL DEFAULT '',
  level INTEGER NOT NULL DEFAULT 1,
  consent_date TEXT,
  snooze_until TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  uni_id TEXT REFERENCES universities(id) ON DELETE SET NULL,
  place TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL DEFAULT '',
  capacity INTEGER,
  gains TEXT NOT NULL DEFAULT '',
  transport TEXT NOT NULL DEFAULT ''
);
CREATE TABLE signals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  event_id INTEGER REFERENCES events(id) ON DELETE SET NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  score INTEGER,
  date TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT ''
);
CREATE INDEX signals_student ON signals(student_id, date);
CREATE TABLE guests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'waiting',
  present INTEGER NOT NULL DEFAULT 0,
  UNIQUE (event_id, student_id)
);
`;

const OLD_TABLES = ["guests", "signals", "notes", "todos", "uni_tasks", "scholarships", "events", "students", "universities"];

const g = globalThis as unknown as { __wartaDb?: Database.Database };

export const newToken = () => crypto.randomBytes(6).toString("base64url");

export function db(): Database.Database {
  if (g.__wartaDb) return g.__wartaDb;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const d = new Database(DB_PATH);
  d.pragma("journal_mode = WAL");
  if ((d.pragma("user_version", { simple: true }) as number) !== VERSION) {
    // Pierwsza wersja aplikacji miała inny układ tabel: zaczynamy od czystej bazy z danymi przykładowymi.
    d.pragma("foreign_keys = OFF");
    d.transaction(() => {
      for (const t of OLD_TABLES) d.exec(`DROP TABLE IF EXISTS ${t}`);
      d.exec(SCHEMA);
      seed(d);
    })();
    d.pragma(`user_version = ${VERSION}`);
  }
  d.pragma("foreign_keys = ON");
  g.__wartaDb = d;
  return d;
}

/** Dane przykładowe. Daty i roczniki liczone względem dnia utworzenia bazy. */
function seed(d: Database.Database) {
  const t = today();
  const back = (days: number) => addDays(t, -days);
  const fwd = (days: number) => addDays(t, days);
  const A = academicYear();

  const uni = d.prepare("INSERT INTO universities (id, name, short, coordinator, coord_email, token) VALUES (?, ?, ?, ?, ?, ?)");
  uni.run("pl", "Politechnika Łódzka", "PŁ", "dr inż. Marta Lis, Wydział Elektrotechniki i Automatyki", "koordynator@example.com", newToken());
  uni.run("agh", "AGH w Krakowie", "AGH", "dr hab. inż. Piotr Sowa, Wydział Inżynierii Materiałowej i Ceramiki", "koordynator.agh@example.com", newToken());
  uni.run("pcz", "Politechnika Częstochowska", "PCz", "dr inż. Ewa Mróz, Wydział Inżynierii Mechanicznej", "koordynator.pcz@example.com", newToken());
  uni.run("szk", "Szkoła średnia w regionie", "Szkoła", "", "", null);

  type Sig = [type: string, title: string, note: string, daysAgo: number, score?: number];
  type S = { key: string; name: string; field: string; uni: string; year: string; left: number; home: string; km: number; level: number; mentor?: string; email?: string; signals: Sig[] };
  const students: S[] = [
    { key: "kacper", name: "Kacper Nowak", field: "Automatyka i robotyka", uni: "pl", year: "III rok", left: 2, home: "Działoszyn", km: 6, level: 4, mentor: "Tomasz (produkcja)", email: "kacper.nowak@example.com",
      signals: [
        ["projekt", "Wskazany przez prowadzącego", "Zadanie: sterowanie młynem cementu. Projekt oceniony najwyżej w grupie.", 3],
        ["ocena", "Ocena opiekuna po praktyce: 5/5", "Samodzielny, pyta o sterowanie piecem. Chce wrócić na lato.", 100, 5],
        ["praktyka", "Praktyka w Warcie", "Cztery tygodnie w dziale automatyki.", 140],
        ["wizyta", "Dzień otwarty w zakładzie", "Przyszedł z kolegą z liceum.", 560],
        ["zapis", "Zapisał się przez kod QR", "Targi Politechniki Łódzkiej.", 620],
      ] },
    { key: "julia", name: "Julia Wójcik", field: "Inżynieria materiałowa, ceramika", uni: "agh", year: "IV rok", left: 1, home: "Pajęczno", km: 14, level: 4, mentor: "Anna (laboratorium)", email: "julia.wojcik@example.com",
      signals: [
        ["projekt", "Temat pracy z Warty", "Praca inżynierska: dodatki mineralne do klinkieru.", 14],
        ["ocena", "Ocena opiekuna po praktyce: 4/5", "Rzetelna w laboratorium.", 450, 4],
        ["praktyka", "Praktyka w Warcie", "Laboratorium.", 460],
        ["zapis", "Zapisała się przez kod QR", "Targi AGH w Krakowie.", 740],
      ] },
    { key: "michal", name: "Michał Zieliński", field: "Zarządzanie i inżynieria produkcji", uni: "pl", year: "II rok", left: 3, home: "Wieluń", km: 24, level: 3, mentor: "Tomasz (produkcja)",
      signals: [
        ["ocena", "Ocena opiekuna po praktyce: 4/5", "Dobrze zorganizowany.", 100, 4],
        ["praktyka", "Praktyka w Warcie", "Praktyka obowiązkowa, planowanie produkcji.", 105],
        ["zapis", "Zapisał się przez kod QR", "Targi PŁ.", 400],
      ] },
    { key: "zuzanna", name: "Zuzanna Dąbrowska", field: "Inżynieria chemiczna", uni: "pl", year: "II rok", left: 3, home: "Trębaczew", km: 1, level: 2,
      signals: [["wizyta", "Dzień otwarty w zakładzie", "Pytała o laboratorium.", 30], ["kontakt", "Studentka odezwała się sama", "Napisała, czy Warta przyjmuje na praktyki.", 70]] },
    { key: "bartosz", name: "Bartosz Lewandowski", field: "Automatyka", uni: "agh", year: "V rok", left: 1, home: "Radomsko", km: 42, level: 5, mentor: "Tomasz (produkcja)",
      signals: [
        ["stypendium", "Umowa stypendialna podpisana", "Zobowiązanie do pracy po dyplomie.", 30],
        ["projekt", "Temat pracy z Warty", "Optymalizacja chłodnika klinkieru.", 250],
        ["ocena", "Ocena opiekuna po praktyce: 5/5", "", 495, 5],
        ["praktyka", "Praktyka w Warcie", "", 500],
      ] },
    { key: "natalia", name: "Natalia Kamińska", field: "Mechanika i budowa maszyn", uni: "pcz", year: "I rok", left: 4, home: "Częstochowa", km: 40, level: 1,
      signals: [["zapis", "Zapisała się przez kod QR", "Targi w Częstochowie.", 160]] },
    { key: "igor", name: "Igor Mazur", field: "Inżynieria materiałowa", uni: "agh", year: "III rok", left: 2, home: "Działoszyn", km: 6, level: 2, email: "igor.mazur@example.com",
      signals: [["kontakt", "Student odezwał się sam", "Pyta o praktyki w laboratorium na lato.", 3], ["wizyta", "Dzień otwarty w zakładzie", "", 190]] },
    { key: "weronika", name: "Weronika Kaczmarek", field: "Automatyka i robotyka", uni: "pl", year: "IV rok", left: 1, home: "Wieluń", km: 24, level: 3, mentor: "Tomasz (produkcja)",
      signals: [["ocena", "Ocena opiekuna po praktyce: 5/5", "Rekomendacja do kolejnego etapu.", 60, 5], ["praktyka", "Praktyka w Warcie", "Dział automatyki.", 64]] },
    { key: "pawel", name: "Paweł Grabowski", field: "Górnictwo i geologia", uni: "agh", year: "V rok", left: 1, home: "Sieradz", km: 55, level: 4,
      signals: [["projekt", "Temat pracy z Warty", "Eksploatacja złoża wapienia w kamieniołomie Warty.", 30]] },
    { key: "ola", name: "Ola Piotrowska", field: "Mechatronika", uni: "pcz", year: "II rok", left: 3, home: "Pajęczno", km: 14, level: 1,
      signals: [["zapis", "Zapisała się przez kod QR", "Targi w Częstochowie.", 14]] },
    { key: "maja", name: "Maja Pawlak", field: "Klasa politechniczna", uni: "szk", year: "maturzysta", left: 5, home: "Sieradz", km: 55, level: 1,
      signals: [["szkola", "Spotkanie w szkole średniej", "Liceum w Sieradzu.", 30]] },
    { key: "filip", name: "Filip Jankowski", field: "Technikum elektryczne", uni: "szk", year: "maturzysta", left: 5, home: "Działoszyn", km: 6, level: 1,
      signals: [["szkola", "Spotkanie w szkole średniej", "Warsztaty ze sterownikiem.", 45]] },
    { key: "amelia", name: "Amelia Sikora", field: "Klasa matematyczno-fizyczna", uni: "szk", year: "przedostatnia klasa", left: 6, home: "Pajęczno", km: 14, level: 1,
      signals: [["szkola", "Spotkanie w szkole średniej", "Liceum w Pajęcznie.", 30]] },
    { key: "szymon", name: "Szymon Wróbel", field: "Energetyka", uni: "pcz", year: "I rok", left: 4, home: "Radomsko", km: 42, level: 1,
      signals: [["zapis", "Zapisał się przez kod QR", "Targi w Częstochowie.", 130]] },
    { key: "hania", name: "Hanna Wiśniewska", field: "Automatyka i robotyka", uni: "pl", year: "I rok", left: 4, home: "Wieluń", km: 24, level: 2,
      signals: [["wizyta", "Dzień otwarty w zakładzie", "", 30], ["zapis", "Zapisała się przez kod QR", "Spotkanie z maturzystami w Wieluniu.", 300]] },
    { key: "dawid", name: "Dawid Krawczyk", field: "Elektrotechnika", uni: "pl", year: "III rok", left: 2, home: "Łódź", km: 95, level: 3, mentor: "Marek (utrzymanie ruchu)",
      signals: [["ocena", "Ocena opiekuna po praktyce: 4/5", "", 120, 4], ["praktyka", "Praktyka w Warcie", "Utrzymanie ruchu.", 125]] },
    { key: "jakub", name: "Jakub Duda", field: "Automatyka", uni: "agh", year: "II rok", left: 3, home: "Kraków", km: 190, level: 1,
      signals: [["zapis", "Zapisał się przez kod QR", "Targi AGH.", 200]] },
  ];

  const st = d.prepare(`INSERT INTO students (token, mentor_token, name, uni_id, field, year_label, grad_year, home, km, email, mentor, level, consent_date, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const sig = d.prepare("INSERT INTO signals (student_id, type, title, note, score, date, author) VALUES (?, ?, ?, ?, ?, ?, ?)");
  const ids: Record<string, number> = {};
  for (const s of students) {
    const first = back(Math.max(...s.signals.map((x) => x[3])));
    const r = st.run(newToken(), newToken(), s.name, s.uni, s.field, s.year, A + s.left, s.home, s.km, s.email ?? "", s.mentor ?? "", s.level, first, first);
    ids[s.key] = Number(r.lastInsertRowid);
    for (const [type, title, note, days, score] of s.signals) sig.run(ids[s.key], type, title, note, score ?? null, back(days), type === "zapis" ? "formularz" : "Dominika");
  }

  const ev = d.prepare("INSERT INTO events (type, title, place, date, time, capacity, gains, transport, uni_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
  const e = (type: string, title: string, place: string, date: string, time: string, cap: number | null, gains: string, transport = "", uniId: string | null = null) =>
    Number(ev.run(type, title, place, date, time, cap, gains, transport, uniId).lastInsertRowid);

  const mill = e("projekt", "Zadanie projektowe PŁ: sterowanie młynem cementu", "Łódź", back(40), "semestr zimowy", 20,
    "Prawdziwe dane z czujników młyna\nKoordynator uczelni prowadzi i ocenia projekty\nNajlepsi dostają płatną praktykę i temat pracy", "", "pl");

  const open = e("zaklad", "Dzień otwarty: zobacz piec od środka", "Trębaczew", fwd(15), "10:00–14:00", 40,
    "Zwiedzanie pieca i centralnej sterowni z inżynierami\nRozmowa o płatnych praktykach na lato\nObiad z pracownikami, którzy wrócili w rodzinne strony",
    "Łódź, kampus PŁ: wyjazd 7:30, 20 miejsc\nKraków, kampus AGH: wyjazd 7:00, 20 miejsc\nCzęstochowa, PCz: wyjazd 8:30, 15 miejsc");
  const xmas = e("region", "Święta w domu: spotkanie studentów z okolicy", "Wieluń", fwd(26), "18:00", 30,
    "Luźne spotkanie z inżynierami, którzy też tu wrócili\nPraca blisko domu: zarobki, koszty życia, budowa domu\nTematy prac dyplomowych do wzięcia");
  e("uczelnia", "Prelekcja na AGH: jak działa piec cementowy", "Kraków", fwd(48), "12:00", 80,
    "Wykład kierownika produkcji, absolwenta AGH\nZapis przez kod QR na dzień otwarty z autokarem");
  e("szkola", "Spotkanie z maturzystami: studiuj i wróć", "Sieradz", fwd(54), "10:00", 90,
    "Które kierunki prowadzą do pracy w Warcie\nStypendium już od I roku\nHistorie pracowników z regionu");
  e("projekt", "Zadanie projektowe PCz: przeglądy przenośników", "Częstochowa", fwd(94), "semestr letni", 25,
    "Prawdziwe dane z zakładu do projektu\nNajlepszych wskazuje koordynator uczelni\nTemat może przejść w pracę inżynierską", "", "pcz");
  e("uczelnia", "Targi pracy Politechniki Łódzkiej", "Łódź", fwd(110), "10:00–16:00", null,
    "Rozmowa z inżynierami przy stoisku\nZapis przez kod QR na płatne praktyki");
  const summer = e("praktyka", "Płatne praktyki wakacyjne", "Trębaczew", `${A + 1}-07-01`, "4 tygodnie", 12,
    "Wynagrodzenie za cały okres praktyki\nNocleg w Działoszynie opłacony przez Wartę\nOpiekun z produkcji i ocena na koniec",
    "Dojazd z noclegu busem zakładowym");

  const gu = d.prepare("INSERT INTO guests (event_id, student_id, status) VALUES (?, ?, ?)");
  const guests: [number, string, string][] = [
    [open, "ola", "going"], [open, "maja", "going"], [open, "filip", "going"], [open, "natalia", "waiting"], [open, "szymon", "waiting"], [open, "jakub", "declined"],
    [xmas, "hania", "going"], [xmas, "weronika", "going"], [xmas, "michal", "waiting"],
    [summer, "zuzanna", "going"], [summer, "igor", "waiting"],
    [mill, "kacper", "going"], [mill, "michal", "going"], [mill, "hania", "going"], [mill, "dawid", "going"],
  ];
  for (const [ev, key, status] of guests) gu.run(ev, ids[key], status);
  d.prepare("UPDATE guests SET present = 1 WHERE event_id = ? AND student_id = ?").run(mill, ids.kacper);
  d.prepare("UPDATE signals SET event_id = ?, author = ? WHERE student_id = ? AND type = 'projekt'").run(mill, "dr inż. Marta Lis (PŁ)", ids.kacper);
}
