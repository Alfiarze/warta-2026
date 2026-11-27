import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { addDays, today } from "./format";
import { PLACES_SEED } from "./places";

const DB_PATH = process.env.WARTA_DB ?? path.join(process.cwd(), "data", "warta.db");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS universities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short TEXT NOT NULL,
  fields TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 0,
  contact TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  field TEXT NOT NULL DEFAULT '',
  uni_id TEXT REFERENCES universities(id) ON DELETE SET NULL,
  year TEXT NOT NULL DEFAULT '',
  km INTEGER,
  home TEXT NOT NULL DEFAULT '',
  mentor TEXT NOT NULL DEFAULT '',
  level INTEGER NOT NULL DEFAULT 1,
  next_step TEXT NOT NULL DEFAULT '',
  grad_year INTEGER,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  interests TEXT NOT NULL DEFAULT '',
  preferred_contact TEXT NOT NULL DEFAULT '',
  consent_date TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS signals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS signals_student ON signals(student_id, date);
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS todos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  why TEXT NOT NULL DEFAULT '',
  due TEXT,
  href TEXT NOT NULL DEFAULT '',
  student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
  done INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  place TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL DEFAULT '',
  capacity INTEGER,
  gains TEXT NOT NULL DEFAULT '',
  signal TEXT NOT NULL DEFAULT '',
  invite TEXT NOT NULL DEFAULT '',
  agenda TEXT NOT NULL DEFAULT '',
  transport TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS guests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  student_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  uni TEXT NOT NULL DEFAULT '',
  ride TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'waiting',
  present INTEGER NOT NULL DEFAULT 0,
  reminded INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS uni_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uni_id TEXT REFERENCES universities(id) ON DELETE SET NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  course TEXT NOT NULL DEFAULT '',
  period TEXT NOT NULL DEFAULT '',
  apps TEXT NOT NULL DEFAULT '',
  picked_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'Szkic'
);
CREATE TABLE IF NOT EXISTS scholarships (
  student_id INTEGER PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
  stage INTEGER NOT NULL DEFAULT 1,
  amount TEXT NOT NULL DEFAULT '',
  years TEXT NOT NULL DEFAULT '',
  start TEXT NOT NULL DEFAULT ''
);
`;

const g = globalThis as unknown as { __wartaDb?: Database.Database };

export function db(): Database.Database {
  if (g.__wartaDb) return g.__wartaDb;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const d = new Database(DB_PATH);
  d.pragma("journal_mode = WAL");
  d.pragma("foreign_keys = ON");
  d.exec(SCHEMA);
  const { n } = d.prepare("SELECT COUNT(*) AS n FROM universities").get() as { n: number };
  migrate(d);
  if (n === 0) seed(d);
  backfill(d);
  g.__wartaDb = d;
  return d;
}

function addColumn(d: Database.Database, table: string, col: string, type: string) {
  const cols = d.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === col)) d.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${type}`);
}

/** Zmiany schematu dla istniejących baz: miejsca z całej Polski. */
function migrate(d: Database.Database) {
  d.exec("CREATE TABLE IF NOT EXISTS places (name TEXT PRIMARY KEY, lat REAL NOT NULL, lon REAL NOT NULL)");
  addColumn(d, "universities", "city", "TEXT");
  addColumn(d, "signals", "place", "TEXT");
  const ins = d.prepare("INSERT OR IGNORE INTO places (name, lat, lon) VALUES (?, ?, ?)");
  d.transaction(() => {
    for (const [name, lat, lon] of PLACES_SEED) ins.run(name, lat, lon);
  })();
}

/** Uzupełnia brakujące miasta uczelni i miejsca sygnałów. Idempotentne. */
function backfill(d: Database.Database) {
  const city = d.prepare("UPDATE universities SET city = ? WHERE id = ? AND city IS NULL");
  city.run("Łódź", "pl");
  city.run("Kraków", "agh");
  city.run("Częstochowa", "pcz");
  const uni = d.prepare("INSERT OR IGNORE INTO universities (id, name, short, fields, status, active, contact, city) VALUES (?, ?, ?, ?, 'Do nawiązania', 0, '', ?)");
  uni.run("pwr", "Politechnika Wrocławska", "PWr", "Inżynieria materiałowa, Automatyka i robotyka, Górnictwo", "Wrocław");
  uni.run("psl", "Politechnika Śląska", "PŚ", "Technologia chemiczna, Automatyka, Górnictwo i geologia", "Gliwice");
  uni.run("psk", "Politechnika Świętokrzyska", "PŚk", "Budownictwo, Inżynieria materiałowa, Mechatronika", "Kielce");
  uni.run("po", "Politechnika Opolska", "PO", "Mechanika i budowa maszyn, Automatyka, Energetyka", "Opole");
  uni.run("pw", "Politechnika Warszawska", "PW", "Inżynieria chemiczna i procesowa, Automatyka i robotyka", "Warszawa");
  d.exec(`
    UPDATE signals SET place = CASE
      WHEN type IN ('wizyta', 'praktyka', 'ocena') THEN 'Trębaczew'
      WHEN type IN ('targi', 'projekt', 'temat') THEN (SELECT u.city FROM students s JOIN universities u ON u.id = s.uni_id WHERE s.id = signals.student_id)
      ELSE NULL END
    WHERE place IS NULL;
    UPDATE signals SET place = (SELECT NULLIF(home, '') FROM students WHERE id = signals.student_id) WHERE place IS NULL;
  `);
}

/** Dane przykładowe z projektu „Indeks Warty”, daty liczone względem dnia utworzenia bazy. */
function seed(d: Database.Database) {
  const t = today();
  const back = (days: number) => addDays(t, -days);
  const fwd = (days: number) => addDays(t, days);

  d.transaction(() => {
    const uni = d.prepare("INSERT INTO universities (id, name, short, fields, status, active, contact) VALUES (?, ?, ?, ?, ?, ?, ?)");
    uni.run("pl", "Politechnika Łódzka", "PŁ", "Automatyka i robotyka, Zarządzanie i inżynieria produkcji, Inżynieria chemiczna", "Współpraca aktywna", 1, "[prowadzący, do uzupełnienia]");
    uni.run("agh", "AGH w Krakowie", "AGH", "Inżynieria materiałowa (ceramika), Automatyka, Górnictwo i geologia", "Współpraca aktywna", 1, "[prowadzący, do uzupełnienia]");
    uni.run("pcz", "Politechnika Częstochowska", "PCz", "Mechanika i budowa maszyn, Mechatronika, Energetyka", "Pilotaż od marca 2027", 0, "[do ustalenia]");
    uni.run("szk", "Szkoły średnie w regionie", "Szkoła", "Licea i technika w Sieradzu, Wieluniu, Radomsku i Pajęcznie", "Spotkania z maturzystami", 0, "dyrekcje szkół");

    const st = d.prepare(`INSERT INTO students (name, field, uni_id, year, km, home, mentor, level, next_step, grad_year, interests, preferred_contact, consent_date, created_at)
      VALUES (@name, @field, @uni, @year, @km, @home, @mentor, @level, @next, @grad, @interests, @pref, @consent, @created)`);
    const sig = d.prepare("INSERT INTO signals (student_id, type, title, note, date, author) VALUES (?, ?, ?, ?, ?, ?)");

    type S = { key: string; name: string; field: string; uni: string; year: string; km: number; home: string; mentor: string; level: number; next: string; grad: number; interests?: string; pref?: string;
      signals: [string, string, string, number, string?][] };
    const students: S[] = [
      { key: "kacper", name: "Kacper Nowak", field: "Automatyka i robotyka", uni: "pl", year: "III rok", km: 6, home: "Działoszyn", mentor: "Tomasz (produkcja)", level: 4, grad: 2028,
        interests: "automatyka pieca, sterowanie młynem, PLC", pref: "SMS i e-mail, nie w czasie sesji",
        next: "Zaproponuj temat pracy inżynierskiej o sterowaniu młynem cementu. Projekt zaliczeniowy oceniono najwyżej w grupie.",
        signals: [
          ["projekt", "Projekt zaliczeniowy z Warty", "Sterowanie młynem cementu. Prowadzący ocenił projekt najwyżej w grupie i poleca Kacpra.", 3, "Dominika"],
          ["ocena", "Ocena opiekuna po praktyce: 5/5", "Samodzielny, pyta o sterowanie piecem. Chce wrócić na lato.", 100, "Tomasz, produkcja"],
          ["praktyka", "Praktyka obowiązkowa w Warcie", "Cztery tygodnie w dziale automatyki.", 140, "Dominika"],
          ["wizyta", "Dzień otwarty w zakładzie", "Przyszedł z kolegą z liceum. Zapisał się do Indeksu.", 560, "Kod QR przy wejściu"],
          ["targi", "Rozmowa na targach PŁ", "Pytał o automatykę pieca. Zostawił kontakt.", 620, "Tomasz na stoisku"],
        ] },
      { key: "julia", name: "Julia Wójcik", field: "Inżynieria materiałowa, ceramika", uni: "agh", year: "IV rok", km: 14, home: "Pajęczno", mentor: "Dominika (kadry)", level: 3, grad: 2027,
        next: "Umów rozmowę o stypendium. Pisze pracę na temat z Warty i spełnia warunki programu.",
        signals: [["temat", "Temat pracy inżynierskiej", "Temat: dodatki mineralne do klinkieru.", 14], ["praktyka", "Praktyka w Warcie", "Laboratorium, ocena 4/5.", 460], ["targi", "Rozmowa na targach", "Targi AGH w Krakowie.", 740]] },
      { key: "michal", name: "Michał Zieliński", field: "Zarządzanie i inżynieria produkcji", uni: "pl", year: "II rok", km: 28, home: "Wieluń", mentor: "", level: 2, grad: 2029,
        next: "Brak sygnału od 3 miesięcy po dobrej praktyce. Zaproś na projekt zaliczeniowy w semestrze letnim.",
        signals: [["praktyka", "Praktyka w Warcie", "Praktyka obowiązkowa, ocena 4/5.", 100], ["targi", "Rozmowa na targach", "Targi PŁ.", 400]] },
      { key: "zuzanna", name: "Zuzanna Dąbrowska", field: "Inżynieria chemiczna", uni: "pl", year: "II rok", km: 1, home: "Trębaczew", mentor: "Dominika (kadry)", level: 2, grad: 2029,
        next: "Zaproponuj praktykę obowiązkową w laboratorium na lato 2027.",
        signals: [["kontakt", "Zapis na dzień otwarty", "Zapisała się na dzień otwarty.", 4], ["wizyta", "Dzień otwarty w zakładzie", "Dzień otwarty dla studentów z okolicy.", 30], ["kontakt", "Student odezwał się sam", "Napisała sama, pytała o laboratorium.", 70]] },
      { key: "bartosz", name: "Bartosz Lewandowski", field: "Automatyka", uni: "agh", year: "V rok", km: 42, home: "Radomsko", mentor: "Tomasz (produkcja)", level: 5, grad: 2027,
        next: "Przygotuj plan rocznego wdrożenia i termin egzaminu wewnętrznego po obronie.",
        signals: [["ocena", "Umowa stypendialna podpisana", "Zobowiązanie do pracy po dyplomie.", 30], ["temat", "Temat pracy inżynierskiej", "Praca: optymalizacja chłodnika klinkieru.", 250], ["praktyka", "Praktyka w Warcie", "Ocena 5/5.", 500]] },
      { key: "natalia", name: "Natalia Kamińska", field: "Mechanika i budowa maszyn", uni: "pcz", year: "I rok", km: 48, home: "Częstochowa", mentor: "", level: 1, grad: 2030,
        next: "Jedyny sygnał to targi 5 miesięcy temu. Zaproś na dzień otwarty z dojazdem z Częstochowy.",
        signals: [["targi", "Rozmowa na targach", "Zostawiła e-mail, I rok.", 160]] },
      { key: "igor", name: "Igor Mazur", field: "Inżynieria materiałowa", uni: "agh", year: "III rok", km: 5, home: "Działoszyn", mentor: "Dominika (kadry)", level: 2, grad: 2028,
        next: "Sam zapytał o praktyki. Odpowiedz w tym tygodniu i zaproponuj praktykę w laboratorium na lato 2027.",
        signals: [["kontakt", "Student odezwał się sam", "Napisał sam, pytał o praktyki w laboratorium.", 14], ["wizyta", "Dzień otwarty w zakładzie", "Dzień otwarty.", 190]] },
      { key: "weronika", name: "Weronika Kaczmarek", field: "Automatyka i robotyka", uni: "pl", year: "IV rok", km: 24, home: "Wieluń", mentor: "Tomasz (produkcja)", level: 3, grad: 2027,
        next: "Po praktyce z oceną 5/5 zaproponuj temat pracy inżynierskiej z automatyki pieca.",
        signals: [["ocena", "Ocena opiekuna po praktyce: 5/5", "Rekomendacja do kolejnego etapu.", 60], ["praktyka", "Praktyka w Warcie", "Dział automatyki.", 100]] },
      { key: "pawel", name: "Paweł Grabowski", field: "Górnictwo i geologia", uni: "agh", year: "V rok", km: 55, home: "Sieradz", mentor: "", level: 4, grad: 2027,
        next: "Pisze pracę o kamieniołomie Warty, ale nie był na praktyce. Zaproponuj krótką praktykę przed obroną.",
        signals: [["temat", "Temat pracy inżynierskiej", "Praca: eksploatacja złoża wapienia.", 30]] },
      { key: "ola", name: "Ola Piotrowska", field: "Mechatronika", uni: "pcz", year: "II rok", km: 14, home: "Pajęczno", mentor: "", level: 1, grad: 2029,
        next: "Zapisała się na dzień otwarty. Po wizycie zaproponuj praktykę obowiązkową.",
        signals: [["targi", "Rozmowa na targach", "Targi w Częstochowie.", 14]] },
      { key: "maja", name: "Maja Pawlak", field: "klasa politechniczna", uni: "szk", year: "maturzystka", km: 55, home: "Sieradz", mentor: "", level: 1, grad: 2031,
        next: "Wybiera studia. Wyślij informację o kierunkach, które prowadzą do pracy w Warcie, i o stypendium.",
        signals: [["szkola", "Spotkanie w szkole średniej", "Spotkanie z maturzystami w liceum.", 30]] },
      { key: "szymon", name: "Szymon Wróbel", field: "Energetyka", uni: "pcz", year: "I rok", km: 42, home: "Radomsko", mentor: "", level: 1, grad: 2030,
        next: "Brak sygnału od 4 miesięcy. Zaproś na spotkanie studentów z okolicy w Wieluniu.",
        signals: [["targi", "Rozmowa na targach", "Zostawił e-mail.", 130]] },
    ];

    const ids: Record<string, number> = {};
    for (const s of students) {
      const first = Math.max(...s.signals.map((x) => x[3]));
      const r = st.run({ name: s.name, field: s.field, uni: s.uni, year: s.year, km: s.km, home: s.home, mentor: s.mentor, level: s.level, next: s.next, grad: s.grad,
        interests: s.interests ?? "", pref: s.pref ?? "", consent: back(first), created: back(first) });
      ids[s.key] = Number(r.lastInsertRowid);
      for (const [type, title, note, days, author] of s.signals) sig.run(ids[s.key], type, title, note, back(days), author ?? "Dominika");
    }

    const note = d.prepare("INSERT INTO notes (student_id, text, author, date) VALUES (?, ?, ?, ?)");
    note.run(ids.kacper, "Prowadzący z PŁ poleca Kacpra. Warto zaproponować temat pracy przed sesją.", "Dominika", back(3));
    note.run(ids.kacper, "Po praktyce pytał, czy może przyjechać w ferie. Mieszka blisko, łatwo go zaprosić.", "Tomasz", back(100));

    const ev = d.prepare(`INSERT INTO events (type, title, place, date, time, capacity, gains, signal, invite, agenda, transport)
      VALUES (@type, @title, @place, @date, @time, @capacity, @gains, @signal, @invite, @agenda, @transport)`);
    const events = [
      { type: "zaklad", title: "Dzień otwarty: zobacz piec od środka", place: "Trębaczew", date: fwd(15), time: "10:00–14:00", capacity: 40,
        gains: "Zwiedzanie pieca i centralnej sterowni z inżynierami\nBezpłatny autokar z Łodzi i Krakowa\nRozmowa o płatnych praktykach na lato 2027",
        signal: "Obecność → poziom 2 „Zna zakład”", invite: "Osoby z Indeksu na poziomie 1, m.in. Natalia Kamińska i studenci z Częstochowy.",
        agenda: "10:00 Powitanie, kawa i krótko o programie „Powrót do Warty”\n10:30 Zwiedzanie pieca i kamieniołomu z inżynierami\n12:00 Centralna sterownia: jak wygląda dyżur operatora\n13:00 Obiad i rozmowy o praktykach, tematach prac i stypendiach\n14:00 Powrót autokarów do Łodzi i Krakowa",
        transport: "Łódź, Politechnika Łódzka: wyjazd 7:30 z kampusu PŁ, 20 miejsc\nKraków, AGH: wyjazd 7:00 z kampusu AGH, 20 miejsc" },
      { type: "region", title: "Święta w domu: spotkanie studentów z okolicy", place: "Wieluń", date: fwd(31), time: "18:00", capacity: 30,
        gains: "Luźne spotkanie z inżynierami, którzy też tu wrócili\nRozmowa o pracy blisko domu i kosztach życia\nTematy prac inżynierskich do wzięcia",
        signal: "Obecność → sygnał „Kontakt”", invite: "Wszyscy studenci z Indeksu, którzy na święta wracają w okolice zakładu.", agenda: "", transport: "" },
      { type: "uczelnia", title: "Prelekcja: jak działa piec cementowy", place: "Kraków", date: fwd(48), time: "12:00", capacity: 80,
        gains: "Wykład kierownika, absolwenta AGH\nZapis na projekt zaliczeniowy z Warty\nBilet na autokar na dzień otwarty",
        signal: "Zapis przez kod QR → sygnał „Targi”", invite: "Julia Wójcik i Bartosz Lewandowski jako ambasadorzy na sali.", agenda: "", transport: "" },
      { type: "szkola", title: "Spotkanie z maturzystami: studiuj i wróć", place: "Sieradz", date: fwd(54), time: "10:00", capacity: 90,
        gains: "Jakie kierunki prowadzą do pracy w Warcie\nProgram stypendialny od I roku\nHistorie pracowników z regionu",
        signal: "Zapis do Indeksu → poziom 1 „Kontakt”", invite: "Zuzanna Dąbrowska jako była uczennica szkoły.", agenda: "", transport: "" },
      { type: "szkola", title: "Warsztaty w technikum: automatyka w cementowni", place: "Radomsko", date: fwd(56), time: "9:00", capacity: 50,
        gains: "Zajęcia na prawdziwym sterowniku\nZaproszenie na dzień otwarty\nInformacja o stypendium na studia",
        signal: "Zapis do Indeksu → poziom 1 „Kontakt”", invite: "Bartosz Lewandowski pochodzi z Radomska.", agenda: "", transport: "" },
      { type: "uczelnia", title: "Zadanie projektowe z produkcji (semestr letni)", place: "Częstochowa", date: fwd(94), time: "", capacity: null,
        gains: "Prawdziwe dane z zakładu do projektu\nNajlepsi dostają płatną praktykę\nTemat może przejść w pracę inżynierską",
        signal: "Ocena prowadzącego → poziom 4", invite: "Natalia Kamińska (I rok) jako obserwatorka.", agenda: "", transport: "" },
      { type: "uczelnia", title: "Targi pracy Politechniki Łódzkiej", place: "Łódź", date: fwd(110), time: "10:00–16:00", capacity: null,
        gains: "Rozmowa z inżynierami przy stoisku\nZapis na praktyki letnie na miejscu\nBezpłatny dojazd na dzień otwarty",
        signal: "Kod QR → sygnał „Targi”", invite: "Kacper Nowak i Michał Zieliński jako ambasadorzy przy stoisku.", agenda: "", transport: "" },
    ];
    const evIds = events.map((e) => Number(ev.run(e).lastInsertRowid));

    const gu = d.prepare("INSERT INTO guests (event_id, student_id, name, uni, ride, status) VALUES (?, ?, ?, ?, ?, ?)");
    const open = evIds[0];
    const guests: [string | null, string, string, string, string][] = [
      ["zuzanna", "Zuzanna Dąbrowska", "Politechnika Łódzka", "własny, 1 km", "going"],
      ["michal", "Michał Zieliński", "Politechnika Łódzka", "autokar z Łodzi", "going"],
      ["igor", "Igor Mazur", "AGH", "autokar z Krakowa", "going"],
      ["ola", "Ola Piotrowska", "Pol. Częstochowska", "własny, 14 km", "going"],
      ["maja", "Maja Pawlak", "Liceum w Sieradzu", "własny, 55 km", "going"],
      [null, "Kamil Sowa", "Politechnika Łódzka", "autokar z Łodzi", "going"],
      [null, "Anna Lis", "Politechnika Łódzka", "autokar z Łodzi", "going"],
      [null, "Jakub Duda", "AGH", "autokar z Krakowa", "going"],
      ["natalia", "Natalia Kamińska", "Pol. Częstochowska", "", "waiting"],
      ["szymon", "Szymon Wróbel", "Pol. Częstochowska", "", "waiting"],
      [null, "Karolina Marek", "Politechnika Łódzka", "", "waiting"],
      [null, "Adam Kur", "AGH", "", "waiting"],
      ["pawel", "Paweł Grabowski", "AGH", "sesja zaliczeniowa", "declined"],
      ["weronika", "Weronika Kaczmarek", "Politechnika Łódzka", "zna już zakład", "declined"],
      [null, "Tymon Wilk", "Politechnika Łódzka", "inny termin", "declined"],
    ];
    for (const [key, name, u, ride, status] of guests) gu.run(open, key ? ids[key] : null, name, u, ride, status);

    const ut = d.prepare("INSERT INTO uni_tasks (uni_id, kind, title, course, period, apps, picked_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    ut.run("pl", "Zadanie projektowe", "Sterowanie młynem cementu: analiza danych z zakładu", "Automatyka i robotyka", "zima 2026/27", "14 osób", ids.kacper, "Ocenione");
    ut.run("pl", "Temat pracy inżynierskiej", "Optymalizacja pracy młyna na podstawie danych z czujników", "Automatyka i robotyka", "luty 2027", "1 osoba", ids.kacper, "Szkic");
    ut.run("agh", "Temat pracy inżynierskiej", "Dodatki mineralne do klinkieru", "Inżynieria materiałowa", "czerwiec 2027", "1 osoba", ids.julia, "W realizacji");
    ut.run("agh", "Zadanie projektowe", "Ograniczenie zużycia energii w chłodniku klinkieru", "Automatyka", "lato 2027", "", null, "Szkic");
    ut.run("pcz", "Zadanie projektowe", "Plan przeglądów przenośników taśmowych", "Mechanika i budowa maszyn", "od marca 2027", "", null, "Szkic");
    ut.run("szk", "Warsztaty", "Automatyka w cementowni: zajęcia na sterowniku", "Technikum w Radomsku", "styczeń 2027", "2 klasy", null, "Zaplanowane");

    d.prepare("INSERT INTO scholarships (student_id, stage, amount, years, start) VALUES (?, 3, '', '', 'lipiec 2027')").run(ids.bartosz);

    const td = d.prepare("INSERT INTO todos (title, why, due, href, student_id) VALUES (?, ?, ?, ?, ?)");
    td.run("Zaproponuj temat pracy inżynierskiej Kacprowi Nowakowi", "Projekt zaliczeniowy oceniono najwyżej w grupie.", t, `/studenci/${ids.kacper}`, ids.kacper);
    td.run("Zadzwoń do Michała Zielińskiego", "Brak sygnału od 3 miesięcy po dobrej praktyce.", t, `/studenci/${ids.michal}`, ids.michal);
    td.run("Wyślij zaproszenia na dzień otwarty", "Zostało 32 wolnych miejsc z 40.", fwd(4), `/wydarzenia/${open}`, null);
    td.run("Umów rozmowę stypendialną z Julią Wójcik", "Pisze pracę na temat z Warty i spełnia warunki.", fwd(7), "/stypendia", ids.julia);
    td.run("Wyślij AGH zadanie projektowe na semestr letni", "Prowadzący czeka na temat do połowy grudnia.", fwd(18), "/uczelnie", null);
  })();
}
