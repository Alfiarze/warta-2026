import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { aiSystem, type AiResult, type Criterion } from "@/lib/criteria";
import { routerJson } from "@/lib/openrouter-json";

/** Ocena dopasowania przez Claude: tylko kryteria tekstowe (kierunek, koło, zaangażowanie, motywacja). Resztę liczy algorytm w przeglądarce. */

const MODEL = "claude-opus-5-5";
// Gdyby filtr bezpieczeństwa odmówił, serwer sam przełącza na model zapasowy (jak w asystencie wydarzeń).
const FALLBACK = { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

export type MatchPerson = { id: string; name: string; field: string; school: string; year: string; club?: string; notes?: string[]; last: string; history: [string, string][] };
export type MatchRequest = { pos: { id: string; name: string; dept: string; fields: string[] }; people: MatchPerson[]; criteria: Criterion[] };

const Schema = z.object({
  kandydaci: z.array(z.object({
    id: z.string().describe("id kandydata dokładnie tak, jak w danych"),
    kryteria: z.array(z.object({
      id: z.string().describe("id kryterium z nawiasu kwadratowego, np. kierunek"),
      punkty: z.number().int().describe("liczba punktów jednego z poziomów tego kryterium"),
      uzasadnienie: z.string().describe("jedno krótkie zdanie po polsku, z konkretem z danych"),
    })),
    do_sprawdzenia: z.string().describe("jedno pytanie do zadania w rozmowie"),
  })),
});

const cut = (s: string, n = 300) => (s.length > n ? `${s.slice(0, n)}…` : s);

function describe(p: MatchPerson) {
  return [
    `id: ${p.id}`, `imię i nazwisko: ${p.name}`, `uczelnia i kierunek: ${p.school}, ${p.field}, ${p.year}`,
    `koło naukowe: ${p.club ? cut(p.club) : "brak danych"}`,
    `ostatnio: ${cut(p.last)}`,
    `historia: ${p.history.slice(0, 8).map(([d, t]) => `${d}: ${cut(t, 160)}`).join("; ") || "brak"}`,
    `notatki z rozmów: ${(p.notes ?? []).slice(0, 5).map((n) => cut(n, 200)).join("; ") || "brak"}`,
  ].join("\n");
}

/** Najbliższy poziom z karty (model ma wybierać poziomy, ale pilnujemy, żeby nie wymyślił innej liczby). */
function snap(c: Criterion | undefined, pts: number) {
  if (!c) return Math.max(0, Math.min(10, Math.round(pts)));
  return c.levels.reduce((best, l) => (Math.abs(l.pts - pts) < Math.abs(best - pts) ? l.pts : best), c.levels[0]?.pts ?? 0);
}

export async function assessMatch(req: MatchRequest): Promise<{ results: Record<string, AiResult>; model: string }> {
  const ai = req.criteria.filter((c) => c.by === "ai");
  const people = req.people.slice(0, 8);
  if (!ai.length || !people.length) return { results: {}, model: MODEL };
  const user = `Stanowisko: ${req.pos.name} (dział: ${req.pos.dept}). Kierunki, z których zwykle rekrutujemy: ${req.pos.fields.join(", ")}.

Oceń każdego kandydata w kryteriach: ${ai.map((c) => c.id).join(", ")}. Zwróć jeden obiekt na kandydata.

<kandydaci>
${people.map(describe).join("\n\n")}
</kandydaci>`;
  let out: z.infer<typeof Schema>;
  let model = MODEL;
  if (process.env.OPENROUTER_API_KEY) {
    // Ten sam dostawca co czat i szkice: OpenRouter.
    out = await routerJson(aiSystem(req.criteria), user, Schema);
    model = process.env.WARTA_MODEL || "z-ai/glm-5.3-flash";
  } else {
    const client = new Anthropic();
    const res = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      ...FALLBACK,
      output_config: { effort: "medium", format: betaZodOutputFormat(Schema) },
      system: aiSystem(req.criteria),
      messages: [{ role: "user", content: user }],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) throw new Error("Model nie zwrócił oceny.");
    out = res.parsed_output;
    model = res.model;
  }
  const byId = new Map(ai.map((c) => [c.id, c]));
  const ids = new Set(people.map((p) => p.id));
  const results: Record<string, AiResult> = {};
  for (const k of out.kandydaci) {
    if (!ids.has(k.id)) continue;
    const scores: AiResult["scores"] = {};
    for (const s of k.kryteria) if (byId.has(s.id)) scores[s.id] = { pts: snap(byId.get(s.id), s.punkty), why: s.uzasadnienie };
    results[k.id] = { scores, check: k.do_sprawdzenia };
  }
  return { results, model };
}
