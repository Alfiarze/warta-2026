import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { aiReady, judgeFound, searchWithClaude, searchWithOpenRouter as searchDirect, type Found, type Verdict } from "./assess";
import { Blocked, searchDdg } from "./ddg";
import { agentsReady, searchWithOpenRouter } from "./openrouter";
import { buildQueries } from "./queries";
import type { Engine, ScoutRun, ScoutState, Signal } from "./types";

/** Stan asystenta w pliku JSON obok bazy (w Dockerze /app/data). */
const FILE = process.env.WARTA_SIGNALS ?? path.join(process.env.WARTA_DB ? path.dirname(process.env.WARTA_DB) : path.join(process.cwd(), "data"), "signals.json");
const HOUR = Number(process.env.SCOUT_HOUR ?? 6); // codziennie o tej godzinie (czas polski)
const MIN_SCORE = 3;

type Db = { lastRun: ScoutRun | null; seen: Record<string, string>; signals: Signal[] };

const g = globalThis as unknown as { __scout?: { running: boolean; timer?: ReturnType<typeof setInterval> } };
const live = (g.__scout ??= { running: false });

async function load(): Promise<Db> {
  try { return JSON.parse(await readFile(/*turbopackIgnore: true*/ FILE, "utf8")) as Db; } catch { return { lastRun: null, seen: {}, signals: [] }; }
}
async function save(db: Db) {
  await mkdir(/*turbopackIgnore: true*/ path.dirname(FILE), { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ `${FILE}.tmp`, JSON.stringify(db, null, 1));
  await rename(/*turbopackIgnore: true*/ `${FILE}.tmp`, /*turbopackIgnore: true*/ FILE);
}

/** Data i godzina w Polsce, niezależnie od strefy serwera. */
function warsaw(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
    .formatToParts(d).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

const key = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/[#?].*$/, "").replace(/\/$/, "").toLowerCase();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getState(): Promise<ScoutState> {
  const db = await load();
  const how = await engine();
  return {
    lastRun: db.lastRun, running: live.running, queries: buildQueries(), aiReady: how !== "ddg" || aiReady(), engine: how,
    schedule: `codziennie o ${HOUR}:00`,
    signals: [...db.signals].sort((a, b) => (a.status === "new" ? 0 : 1) - (b.status === "new" ? 0 : 1) || b.score - a.score || (a.date ?? "9").localeCompare(b.date ?? "9")),
  };
}

export async function setStatus(id: string, status: Signal["status"]) {
  const db = await load();
  db.signals = db.signals.map((s) => (s.id === id ? { ...s, status } : s));
  await save(db);
}

/**
 * Skąd brać wyniki. SCOUT_SEARCH wymusza wybór. Domyślnie: OpenRouter, gdy w Next jest OPENROUTER_API_KEY
 * (bezpośrednio, lib/openrouter); potem Claude z kluczem Anthropic; potem OpenRouter przez serwis agentów
 * (agents/, klucz w agents/.env); na końcu DuckDuckGo.
 */
async function engine(): Promise<Engine> {
  const forced = process.env.SCOUT_SEARCH as Engine | undefined;
  if (forced === "claude" || forced === "openrouter" || forced === "ddg") return forced;
  if (process.env.OPENROUTER_API_KEY) return "openrouter";
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) return "claude";
  return (await agentsReady()) ? "openrouter" : "ddg";
}

async function viaDdg(queries: string[], db: Db, run: ScoutRun, today: string): Promise<Verdict[]> {
  const byUrl = new Map<string, Found>();
  const errors: string[] = [];
  for (const q of queries) {
    try {
      for (const h of await searchDdg(q)) if (!byUrl.has(key(h.url))) byUrl.set(key(h.url), { ...h, query: q });
      run.queries++;
    } catch (e) {
      errors.push((e as Error).message);
      if (e instanceof Blocked) break; // odmowa: nie ponawiamy, spróbujemy jutro
    }
    await sleep(2000 + Math.random() * 2000); // grzecznie wobec wyszukiwarki
  }
  if (errors.length) run.error = `${errors[0]}${run.queries ? ` Przeszło ${run.queries} z ${queries.length} zapytań.` : ""}${aiReady() ? "" : " Uruchom serwis agentów z kluczem OpenRouter (npm run agents) albo ustaw ANTHROPIC_API_KEY, a asystent będzie szukał przez AI."}`;
  run.results = byUrl.size;
  const fresh = [...byUrl.entries()].filter(([k]) => !db.seen[k]).map(([, f]) => f);
  run.fresh = fresh.length;
  return judgeFound(fresh, today);
}

async function viaClaude(queries: string[], db: Db, run: ScoutRun, today: string): Promise<Verdict[]> {
  const { verdicts, searches } = await searchWithClaude(queries, Object.keys(db.seen), today);
  run.queries = searches;
  run.results = verdicts.length;
  const fresh = verdicts.filter((v) => !db.seen[key(v.url)]);
  run.fresh = fresh.length;
  return fresh;
}

async function viaOpenRouter(queries: string[], db: Db, run: ScoutRun, today: string): Promise<Verdict[]> {
  const { verdicts, searches, dropped } = await searchWithOpenRouter(queries, Object.keys(db.seen), today);
  run.queries = searches;
  run.results = verdicts.length;
  const fresh = verdicts.filter((v) => !db.seen[key(v.url)]);
  run.fresh = fresh.length;
  if (dropped) console.log(`[asystent] OpenRouter: pominięto ${dropped} okazji z adresem spoza wyników wyszukiwania`);
  return fresh;
}

/** Jedno przejście: wyszukaj, odsiej już widziane, oceń, zapisz. */
export async function runScout(): Promise<ScoutRun> {
  if (live.running) throw new Error("Wyszukiwanie już trwa.");
  live.running = true;
  const today = warsaw().day;
  const how = await engine();
  const run: ScoutRun = { at: new Date().toISOString(), engine: how, queries: 0, results: 0, fresh: 0, found: 0, ai: how !== "ddg" || aiReady() };
  try {
    const db = await load();
    const queries = buildQueries();
    let verdicts: Verdict[];
    if (how === "openrouter" && process.env.OPENROUTER_API_KEY) {
      const result = await searchDirect(queries, today, new Set(Object.keys(db.seen)), key);
      run.queries = queries.length;
      run.results = result.results;
      run.fresh = result.fresh;
      verdicts = result.verdicts;
    } else {
      verdicts = how === "claude" ? await viaClaude(queries, db, run, today)
        : how === "openrouter" ? await viaOpenRouter(queries, db, run, today)
        : await viaDdg(queries, db, run, today);
    }
    const have = new Set(db.signals.map((s) => key(s.url)));
    for (const v of verdicts) {
      const k = key(v.url);
      db.seen[k] = run.at;
      if (!v.relevant || v.score < MIN_SCORE || (v.date && v.date < today) || have.has(k)) continue;
      have.add(k);
      db.signals.push({
        id: createHash("sha1").update(k).digest("hex").slice(0, 10), url: v.url, source: v.source, snippet: v.snippet, query: v.query,
        foundAt: run.at, status: "new", title: v.title, date: v.date, dateText: v.dateText, city: v.city, type: v.type,
        score: Math.max(1, Math.min(5, v.score)), why: v.why, action: v.action, by: run.ai ? "ai" : "reguły",
      });
      run.found++;
    }
    // Przeterminowane nowe i odrzucone starsze niż 60 dni wypadają z listy.
    const cut = new Date(Date.now() - 60 * 86400000).toISOString();
    db.signals = db.signals.filter((s) => !(s.date && s.date < today && s.status === "new") && !(s.status === "dismissed" && s.foundAt < cut));
    db.lastRun = run;
    await save(db);
    return run;
  } catch (e) {
    run.error = (e as Error).message;
    const db = await load();
    db.lastRun = run;
    await save(db);
    throw e;
  } finally {
    live.running = false;
  }
}

/** Codzienny harmonogram w procesie serwera: co 15 min sprawdza, czy dziś już szukał. */
export function startSchedule() {
  if (live.timer) return;
  const tick = async () => {
    if (live.running) return;
    const now = warsaw();
    const last = (await load()).lastRun;
    if (now.hour >= HOUR && (!last || warsaw(new Date(last.at)).day !== now.day)) {
      runScout().then((r) => console.log(`[asystent] ${r.found} nowych sygnałów z ${r.fresh} nowych wyników`), (e) => console.error("[asystent]", e));
    }
  };
  live.timer = setInterval(tick, 15 * 60 * 1000);
  setTimeout(tick, 30 * 1000);
  console.log(`[asystent] harmonogram: codziennie od ${HOUR}:00 (Europe/Warsaw), plik ${FILE}`);
}
