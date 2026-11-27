import Link from "next/link";
import { connection } from "next/server";
import { addPlace } from "@/app/actions";
import { USER_SIGNAL_TYPES, levelName } from "@/lib/constants";
import { getAllSignals, getEvents, getPlaces, getStudents, getUnis, type StudentRow } from "@/lib/data";
import { ago, daysSince, longDate, today } from "@/lib/format";
import { PLANT, distanceKm } from "@/lib/places";
import { signupLink } from "@/lib/signup";
import PolandMap from "@/components/PolandMap";
import { StatusChip } from "@/components/shared";
import { Submit } from "@/components/ui";

const LAYERS = {
  studia: { label: "Gdzie studiują", color: "#0F3F76", hint: "wyjazdy w roku akademickim: targi, prelekcje, zadania na uczelni" },
  dom: { label: "Skąd pochodzą", color: "#3f7a12", hint: "spotkania w święta i wakacje, gdy studenci wracają do domu" },
  sygnaly: { label: "Sygnały z 12 mies.", color: "#a85a0c", hint: "gdzie realnie spotykamy studentów" },
  uczelnie: { label: "Uczelnie", color: "#04243E", hint: "uczelnie w bazie, także te bez kontaktów" },
} as const;
type Layer = keyof typeof LAYERS;

function osoby(n: number) {
  const d = n % 10, dd = n % 100;
  return `${n} ${n === 1 ? "osoba" : d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? "osoby" : "osób"}`;
}

type Row = {
  name: string; lat: number; lon: number; km: number | null;
  studying: StudentRow[]; from: StudentRow[]; sig12: number; cold: number; unis: string[];
  last?: { title: string; date: string }; next?: { id: number; title: string; date: string };
  score: number; todo: { text: string; kind: "ok" | "go" | "info"; type?: string };
};

export default async function Planowanie({ searchParams }: { searchParams: Promise<{ warstwa?: string; m?: string }> }) {
  await connection();
  const sp = await searchParams;
  const layer: Layer = sp.warstwa && sp.warstwa in LAYERS ? (sp.warstwa as Layer) : "studia";
  const places = getPlaces();
  const byName = new Map(places.map((p) => [p.name.toLowerCase(), p]));
  const plant = byName.get(PLANT.toLowerCase());
  const students = getStudents();
  const signals = getAllSignals().filter((s) => USER_SIGNAL_TYPES.includes(s.type) && daysSince(s.date) <= 365);
  const events = getEvents();
  const unis = getUnis();
  const t = today();
  const signup = await signupLink();

  const rows: Row[] = places
    .filter((p) => p.name !== PLANT)
    .map((p) => {
      const key = p.name.toLowerCase();
      const studying = students.filter((s) => s.uni_city?.toLowerCase() === key);
      const from = students.filter((s) => s.home.toLowerCase() === key);
      const linked = new Map([...studying, ...from].map((s) => [s.id, s]));
      const cold = [...linked.values()].filter((s) => s.status !== "Aktywny").length;
      const sig12 = signals.filter((s) => s.place?.toLowerCase() === key).length;
      const here = events.filter((e) => e.place.toLowerCase() === key);
      const past = here.filter((e) => e.date < t).at(-1);
      const next = here.find((e) => e.date >= t);
      const uniNames = unis.filter((u) => u.city?.toLowerCase() === key).map((u) => u.short || u.name);
      const score = studying.length * 3 + from.length * 2 + sig12 + cold * 2 + (uniNames.length && !studying.length ? 2 : 0);
      let todo: Row["todo"];
      if (next) todo = { text: `Zaplanowane: ${next.title}, ${longDate(next.date)}`, kind: "ok" };
      else if (studying.length >= 2) todo = { text: `Prelekcja lub targi na uczelni: ${osoby(studying.length)} tu studiuje`, kind: "go", type: "uczelnia" };
      else if (from.length >= 2) todo = { text: `Spotkanie w święta lub wakacje: ${osoby(from.length)} stąd pochodzi`, kind: "go", type: "region" };
      else if (uniNames.length && !studying.length) todo = { text: "Uczelnia bez kontaktów: nawiąż współpracę lub wejdź na targi", kind: "go", type: "uczelnia" };
      else if (cold) todo = { text: `Odśwież kontakt: ${osoby(cold)} bez sygnału od 3 mies.`, kind: "info" };
      else todo = { text: "Obserwuj", kind: "info" };
      return { name: p.name, lat: p.lat, lon: p.lon, km: plant ? distanceKm(p, plant) : null, studying, from, sig12, cold, unis: uniNames, last: past, next, score, todo };
    })
    .filter((r) => r.score > 0 || r.next)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

  const value = (r: Row) => (layer === "studia" ? r.studying.length : layer === "dom" ? r.from.length : layer === "sygnaly" ? r.sig12 : r.unis.length);
  const shown = rows.filter((r) => value(r) > 0);
  const top = new Set([...shown].sort((a, b) => value(b) - value(a)).slice(0, 10).map((r) => r.name));
  const sel = rows.find((r) => r.name === sp.m);
  const near = (r: Row) =>
    rows.filter((o) => o !== r && distanceKm(o, r) <= 70).map((o) => `${o.name} (${distanceKm(o, r)} km)`).slice(0, 3);

  // miejsca wpisane w danych, których nie ma na mapie
  const unknown = new Set<string>();
  students.forEach((s) => s.home && !byName.has(s.home.toLowerCase()) && unknown.add(s.home));
  getAllSignals().forEach((s) => s.place && !byName.has(s.place.toLowerCase()) && unknown.add(s.place));
  unis.forEach((u) => u.city && !byName.has(u.city.toLowerCase()) && unknown.add(u.city));

  const href = (p: { warstwa?: string; m?: string }) => {
    const u = new URLSearchParams();
    const w = p.warstwa ?? layer;
    if (w !== "studia") u.set("warstwa", w);
    const m = "m" in p ? p.m : sp.m;
    if (m) u.set("m", m);
    const s = u.toString();
    return `/planowanie${s ? `?${s}` : ""}`;
  };
  const plan = (r: Row) => `/wydarzenia?nowe=1&miejsce=${encodeURIComponent(r.name)}${r.todo.type ? `&rodzaj=${r.todo.type}` : ""}`;

  return (
    <>
      <div className="head">
        <div>
          <span className="kicker">Docieramy do studentów w całej Polsce</span>
          <h1 className="h1">Planowanie wyjazdów</h1>
          <span style={{ color: "var(--ink-2)" }}>Gdzie studiują i skąd pochodzą osoby z Indeksu, gdzie zbieramy sygnały i gdzie warto pojechać.</span>
        </div>
        <Link className="btn" href="/wydarzenia?nowe=1">+ Zaplanuj wydarzenie</Link>
      </div>

      <div className="pills">
        {(Object.keys(LAYERS) as Layer[]).map((k) => (
          <Link key={k} href={href({ warstwa: k })} className={`pill${k === layer ? " on" : ""}`} aria-pressed={k === layer} scroll={false}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: LAYERS[k].color, boxShadow: "0 0 0 2px #fff" }} aria-hidden="true" />
            {LAYERS[k].label}
          </Link>
        ))}
        <span className="small muted">{LAYERS[layer].hint}</span>
      </div>

      <div className="cols">
        <section className="card" aria-label="Mapa Polski" style={{ flex: "999 1 560px", minWidth: 0, padding: 16 }}>
          <PolandMap
            places={places}
            label={`Mapa Polski, warstwa: ${LAYERS[layer].label}`}
            markers={shown.map((r) => ({
              key: r.name, lat: r.lat, lon: r.lon, r: 5 + 4 * Math.sqrt(value(r)), color: LAYERS[layer].color,
              label: top.has(r.name) || r.name === sel?.name ? `${r.name} ${value(r)}` : undefined,
              title: `${r.name}: ${value(r)}`, href: href({ m: r.name }), on: r.name === sel?.name,
            }))}
          />
          <p className="xs muted" style={{ margin: "8px 0 0" }}>Wielkość koła = liczba osób lub sygnałów. Kliknij miasto, żeby zobaczyć, kogo tam mamy. Zielony okrąg: 50 km od zakładu.</p>
        </section>

        <aside className="col-side">
          {sel ? (
            <section className="card" aria-label={`Miasto: ${sel.name}`}>
              <div className="card-h">
                <div>
                  <h2 className="h2">{sel.name}</h2>
                  <span className="small muted">{sel.km != null ? `${sel.km} km od zakładu` : ""}{sel.unis.length ? ` · ${sel.unis.join(", ")}` : ""}</span>
                </div>
                <Link href={href({ m: undefined })} className="small">Zamknij</Link>
              </div>
              <div className="pad stack">
                <span className={`chip ${sel.todo.kind === "ok" ? "ok" : sel.todo.kind === "go" ? "warn" : "info"}`} style={{ whiteSpace: "normal" }}>{sel.todo.text}</span>
                <span className="small" style={{ color: "var(--ink-2)" }}>
                  Ostatnie wydarzenie: {sel.last ? `${sel.last.title}, ${ago(sel.last.date)}` : "jeszcze nas tu nie było"}
                </span>
                {near(sel).length > 0 && <span className="small" style={{ color: "var(--ink-2)" }}>Przy okazji: {near(sel).join(", ")}</span>}
                <div className="actions">
                  {sel.next ? <Link className="btn2" href={`/wydarzenia/${sel.next.id}`}>Otwórz wydarzenie</Link> : <Link className="btn" href={plan(sel)}>Zaplanuj tu wydarzenie</Link>}
                </div>
              </div>
              {[...new Map([...sel.studying, ...sel.from].map((s) => [s.id, s])).values()].map((s) => (
                <div key={s.id} className="row" style={{ alignItems: "center", padding: "10px 20px" }}>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                    <Link href={`/studenci/${s.id}`} style={{ fontWeight: 700, textDecoration: "none" }}>{s.name}</Link>
                    <span className="xs muted">
                      {[sel.studying.includes(s) && `studiuje: ${s.uni_short ?? s.uni_name}`, sel.from.includes(s) && "pochodzi stąd", `poziom ${s.level}: ${levelName(s.level)}`].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                  <StatusChip status={s.status} />
                </div>
              ))}
            </section>
          ) : (
            <section className="dark" aria-label="Jak czytać">
              <span className="lbl">Jak planować</span>
              <p>W roku akademickim jedź tam, gdzie studiują (prelekcja, targi, zadanie projektowe). W święta i wakacje rób spotkania tam, skąd pochodzą. Miasta z uczelnią bez kontaktów to nowe źródła sygnałów.</p>
              <p>Sygnały zbierasz kodem QR z każdego wydarzenia: zapisy trafiają do Indeksu z miejscem, więc mapa sama się uzupełnia.</p>
            </section>
          )}

          <section className="card pad stack" aria-label="Ogólny formularz zapisu">
            <span className="lbl">Ogólny formularz zapisu</span>
            <span className="small" style={{ color: "var(--ink-2)", lineHeight: 1.5 }}>
              Kod na plakat, ulotkę albo stronę kariery. Każdy zapis to sygnał z miejscowością rodzinną i uczelnią, więc trafia na tę mapę.
            </span>
            <div style={{ width: 150, alignSelf: "center" }} dangerouslySetInnerHTML={{ __html: signup.svg }} />
            <a href={signup.url} target="_blank" className="small" style={{ wordBreak: "break-all" }}>{signup.url}</a>
          </section>

          {unknown.size > 0 && (
            <section className="card pad stack" aria-label="Brak na mapie">
              <span className="lbl">Brak na mapie</span>
              <span className="small" style={{ color: "var(--ink-2)" }}>Te miejscowości są w danych, ale nie mają współrzędnych: <b>{[...unknown].join(", ")}</b>.</span>
            </section>
          )}

          <details className="add card pad">
            <summary className="link">+ Dodaj miejscowość do mapy</summary>
            <form action={addPlace} className="form flat" style={{ marginTop: 12 }}>
              <label className="wide">Nazwa *<input type="text" name="name" required defaultValue={[...unknown][0] ?? ""} /></label>
              <label>Szerokość *<input type="text" name="lat" required placeholder="51.11" inputMode="decimal" /></label>
              <label>Długość *<input type="text" name="lon" required placeholder="17.03" inputMode="decimal" /></label>
              <span className="xs muted wide">Współrzędne: w Mapach Google kliknij miejsce prawym przyciskiem i skopiuj pierwszą linię.</span>
              <div className="form-actions"><Submit>Dodaj</Submit></div>
            </form>
          </details>
        </aside>
      </div>

      <section className="card" aria-label="Gdzie jechać">
        <div className="card-h">
          <h2 className="h2">Gdzie jechać: miasta według potencjału</h2>
          <span className="small muted">Studenci na miejscu, osoby stąd, sygnały i kontakty do odświeżenia</span>
        </div>
        <div className="tbl-wrap">
          <table style={{ minWidth: 960 }}>
            <thead>
              <tr><th>Miasto</th><th>Studiują</th><th>Pochodzą</th><th>Sygnały 12 mies.</th><th>Bez kontaktu</th><th>Uczelnie</th><th>Co zrobić</th><th></th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className={r.name === sel?.name ? "sel" : undefined}>
                  <td>
                    <Link href={href({ m: r.name })} scroll={false} style={{ fontWeight: 700 }}>{r.name}</Link>
                    <br /><span className="xs muted">{r.km != null ? `${r.km} km` : ""}{r.last ? ` · byliśmy ${ago(r.last.date)}` : ""}</span>
                  </td>
                  <td>{r.studying.length || "–"}</td>
                  <td>{r.from.length || "–"}</td>
                  <td>{r.sig12 || "–"}</td>
                  <td>{r.cold ? <span className="chip warn">{r.cold}</span> : "–"}</td>
                  <td>{r.unis.join(", ") || "–"}</td>
                  <td style={{ maxWidth: 320 }}>
                    <span style={{ color: r.todo.kind === "ok" ? "var(--green-ink)" : "var(--ink)" }}>{r.todo.text}</span>
                    {near(r).length > 0 && <><br /><span className="xs muted">Przy okazji: {near(r).join(", ")}</span></>}
                  </td>
                  <td>
                    {r.next ? (
                      <Link className="btn2 sm" href={`/wydarzenia/${r.next.id}`}>Wydarzenie</Link>
                    ) : (
                      <Link className="btn-o sm" href={plan(r)}>Zaplanuj</Link>
                    )}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={8}><p className="empty">Brak danych o miejscach.</p></td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
