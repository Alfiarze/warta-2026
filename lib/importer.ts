/**
 * Import eksportu z systemu kadrowo-płacowego: CSV (UTF-8 albo Windows-1250, średnik/przecinek/tab) lub Excel .xlsx.
 * Bez zewnętrznych bibliotek: .xlsx to ZIP z XML-em, rozpakowujemy go wbudowanym DecompressionStream.
 */
import { norm, type Contract, type Employee, type Sex } from "./staff";

export type Field = "id" | "title" | "dept" | "hired" | "contract" | "born" | "sex" | "early";

export const FIELDS: { id: Field; label: string; required?: boolean; names: string[] }[] = [
  { id: "id", label: "Nr ewidencyjny", names: ["nr ewidencyjny", "numer ewidencyjny", "nr ewid", "nr kadrowy", "nr pracownika", "numer pracownika", "identyfikator", "id pracownika", "id"] },
  { id: "title", label: "Stanowisko", required: true, names: ["stanowisko", "nazwa stanowiska"] },
  { id: "dept", label: "Dział", names: ["dzial", "wydzial", "komorka organizacyjna", "komorka", "jednostka"] },
  { id: "hired", label: "Data zatrudnienia", names: ["data zatrudnienia", "zatrudniony od", "data przyjecia", "data rozpoczecia pracy", "zatrudnienie od"] },
  { id: "contract", label: "Rodzaj umowy", names: ["rodzaj umowy", "typ umowy", "umowa", "forma zatrudnienia"] },
  { id: "born", label: "Rok urodzenia", required: true, names: ["rok urodzenia", "data urodzenia", "urodzony", "urodzenie"] },
  { id: "sex", label: "Płeć", required: true, names: ["plec"] },
  { id: "early", label: "Wcześniejsza emerytura", names: ["wczesniejsza emerytura", "prawo do wczesniejszej emerytury", "emerytura pomostowa", "pomostowa", "szczegolne warunki", "szczegolny charakter"] },
];

export type ImportResult = {
  file: string;
  rows: Employee[];
  columns: { field: Field; header: string | null }[];
  ignored: string[];
  skipped: { line: number; reason: string }[];
  error?: string;
};

/* ---------- odczyt pliku ---------- */

export async function readExport(file: File): Promise<ImportResult> {
  const buf = await file.arrayBuffer();
  const head = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
  const empty = (error: string): ImportResult => ({ file: file.name, rows: [], columns: [], ignored: [], skipped: [], error });
  try {
    if (head[0] === 0x50 && head[1] === 0x4b) return fromTable(await readXlsx(buf), file.name);
    if (head[0] === 0xd0 && head[1] === 0xcf) return empty("To stary format Excela (.xls). Zapisz plik jako .xlsx albo CSV i wgraj ponownie.");
    return fromTable(parseCsv(decode(buf)), file.name);
  } catch {
    return empty("Nie udało się odczytać pliku. Sprawdź, czy to eksport w formacie .xlsx albo CSV.");
  }
}

/** Eksporty z polskich systemów kadrowych bywają w Windows-1250: najpierw próbujemy UTF-8. */
function decode(buf: ArrayBuffer): string {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(buf).replace(/^﻿/, ""); }
  catch { return new TextDecoder("windows-1250").decode(buf); }
}

export function parseCsv(text: string): string[][] {
  const first = text.split(/\r?\n/, 1)[0];
  const n = (c: string) => first.split(c).length;
  const d = [";", "\t", ","].sort((a, b) => n(b) - n(a))[0];
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === d) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/* ---------- .xlsx: ZIP + XML ---------- */

async function inflate(data: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function unzip(buf: ArrayBuffer): Map<string, () => Promise<string>> {
  const v = new DataView(buf);
  let eocd = buf.byteLength - 22;
  while (eocd >= 0 && v.getUint32(eocd, true) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error("zip");
  const count = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  const out = new Map<string, () => Promise<string>>();
  const td = new TextDecoder();
  for (let i = 0; i < count; i++) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true);
    const nl = v.getUint16(p + 28, true), el = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), local = v.getUint32(p + 42, true);
    const name = td.decode(new Uint8Array(buf, p + 46, nl));
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    const raw = new Uint8Array(buf, start, size);
    out.set(name, async () => td.decode(method === 8 ? await inflate(raw) : raw));
    p += 46 + nl + el + cl;
  }
  return out;
}

const xml = (s: string) => new DOMParser().parseFromString(s, "application/xml");
const tags = (d: Document | Element, name: string) => Array.from(d.getElementsByTagNameNS("*", name));

async function readXlsx(buf: ArrayBuffer): Promise<string[][]> {
  const zip = unzip(buf);
  const get = async (n: string) => (zip.has(n) ? xml(await zip.get(n)!()) : null);
  const shared = (await get("xl/sharedStrings.xml"));
  const strings = shared ? tags(shared, "si").map((si) => tags(si, "t").map((t) => t.textContent ?? "").join("")) : [];

  // Pierwszy arkusz skoroszytu (kolejność z workbook.xml), awaryjnie pierwszy plik arkusza.
  let sheet = "";
  const wb = await get("xl/workbook.xml"), rels = await get("xl/_rels/workbook.xml.rels");
  const rid = wb && tags(wb, "sheet")[0]?.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
  const target = rid && rels ? tags(rels, "Relationship").find((r) => r.getAttribute("Id") === rid)?.getAttribute("Target") : null;
  if (target) sheet = target.startsWith("/") ? target.slice(1) : `xl/${target}`;
  if (!zip.has(sheet)) sheet = [...zip.keys()].filter((k) => /^xl\/worksheets\/[^/]+\.xml$/.test(k)).sort()[0];
  const doc = await get(sheet);
  if (!doc) throw new Error("sheet");

  const col = (ref: string) => { let n = 0; for (const ch of ref.replace(/\d+/g, "")) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  return tags(doc, "row").map((r) => {
    const row: string[] = [];
    for (const c of tags(r, "c")) {
      const t = c.getAttribute("t"), v = tags(c, "v")[0]?.textContent ?? "";
      const val = t === "s" ? strings[+v] ?? "" : t === "inlineStr" ? tags(c, "t").map((x) => x.textContent ?? "").join("") : v;
      const i = c.getAttribute("r") ? col(c.getAttribute("r")!) : row.length;
      row[i] = val;
    }
    return Array.from(row, (x) => x ?? "");
  });
}

/* ---------- tabela → pracownicy ---------- */

/** Data z tekstu (2026-03-01, 01.03.2026) albo z liczby seryjnej Excela. */
function parseDate(v: string): string | null {
  const s = v.trim();
  let m = s.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = s.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  const n = Number(s.replace(",", "."));
  if (Number.isFinite(n) && n > 3000 && n < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 864e5).toISOString().slice(0, 10);
  return null;
}
function parseYear(v: string): number | null {
  const s = v.trim();
  if (/^\d{4}$/.test(s)) return +s;
  const d = parseDate(s);
  return d ? +d.slice(0, 4) : null;
}
function parseSex(v: string): Sex | null {
  const s = norm(v);
  if (/^(k|kobieta|f|female|z|zenska)$/.test(s)) return "K";
  if (/^(m|mezczyzna|male|meska)$/.test(s)) return "M";
  return null;
}
const parseContract = (v: string): Contract => (/(^| )okreslon|probn|zastepstw/.test(norm(v)) && !/nieokreslon/.test(norm(v)) ? "określony" : "nieokreślony");
const parseBool = (v: string) => /^(tak|t|1|x|yes|y|true|prawda)$/.test(norm(v));

function matchField(header: string): Field | null {
  const h = norm(header);
  if (!h) return null;
  for (const f of FIELDS) if (f.names.some((n) => h === n)) return f.id;
  for (const f of FIELDS) if (f.names.some((n) => n.length > 3 && h.includes(n))) return f.id;
  return null;
}

export function fromTable(table: string[][], file: string): ImportResult {
  // Wiersz nagłówka: pierwszy z co najmniej trzema rozpoznanymi kolumnami (eksporty miewają tytuł nad tabelą).
  const hi = table.slice(0, 15).findIndex((r) => new Set(r.map(matchField).filter(Boolean)).size >= 3);
  if (hi < 0) return { file, rows: [], columns: [], ignored: [], skipped: [], error: "Nie znaleziono nagłówków kolumn. Potrzebne są co najmniej: Stanowisko, Rok (albo data) urodzenia i Płeć." };
  const header = table[hi];
  const idx: Partial<Record<Field, number>> = {};
  const ignored: string[] = [];
  header.forEach((h, i) => { const f = matchField(h); if (f && idx[f] === undefined) idx[f] = i; else if (h.trim()) ignored.push(h.trim()); });
  const columns = FIELDS.map((f) => ({ field: f.id, header: idx[f.id] !== undefined ? header[idx[f.id]!] : null }));
  const missing = FIELDS.filter((f) => f.required && idx[f.id] === undefined).map((f) => f.label);
  if (missing.length) return { file, rows: [], columns, ignored, skipped: [], error: `Brak wymaganych kolumn: ${missing.join(", ")}.` };

  const rows: Employee[] = [];
  const skipped: ImportResult["skipped"] = [];
  const seen = new Set<string>();
  table.slice(hi + 1).forEach((r, k) => {
    const line = hi + k + 2;
    const cell = (f: Field) => (idx[f] !== undefined ? (r[idx[f]!] ?? "").trim() : "");
    if (r.every((c) => !c?.trim())) return;
    const title = cell("title"), born = parseYear(cell("born")), sex = parseSex(cell("sex"));
    const id = cell("id") || `w${line}`;
    const reason = !title ? "brak stanowiska" : !born || born < 1930 || born > 2012 ? "brak lub błędny rok urodzenia" : !sex ? "nieznana płeć (oczekiwane K albo M)" : seen.has(id) ? `powtórzony nr ewidencyjny ${id}` : null;
    if (reason) { skipped.push({ line, reason }); return; }
    seen.add(id);
    rows.push({ id, title, dept: cell("dept") || "–", hired: parseDate(cell("hired")), contract: parseContract(cell("contract")), born: born!, sex: sex!, early: parseBool(cell("early")) });
  });
  return { file, rows, columns, ignored, skipped };
}
