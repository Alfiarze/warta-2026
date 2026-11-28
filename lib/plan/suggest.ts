import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Change } from "@/lib/changes";
import { routerJson } from "@/lib/openrouter-json";

/** Propozycje zmian w zespole od Claude: automatyzacja, przejęcie obowiązków, mniejszy zespół, nowe miejsca. */

const MODEL = "claude-opus-5-5";
const FALLBACK = { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

export type PlanPosition = { id: string; name: string; dept: string; fields: string[]; mentor: string | null; out: Record<string, number>; cut: Record<string, number>; add: Record<string, number>; candidates: number };
export type PlanRequest = { positions: PlanPosition[]; changes: { title: string; kind: string; pos: string; year: number; status: string }[]; headcount: number };

const Item = z.object({
  kind: z.enum(["auto", "przejecie", "redukcja", "nowe"]).describe("auto: automatyzacja zamiast zastępstwa; przejecie: obowiązki przejmuje inne stanowisko; redukcja: zespół maleje przez naturalne odejście; nowe: nowe miejsca"),
  pos: z.string().describe("id stanowiska z listy; dla zupełnie nowego stanowiska krótki id z małych liter, np. ccs"),
  newPosName: z.string().nullable().describe("tylko dla nowego stanowiska spoza listy: nazwa; inaczej null"),
  newPosDept: z.string().nullable().describe("dział nowego stanowiska albo null"),
  newPosFields: z.array(z.string()).describe("kierunki studiów nowego stanowiska; pusta lista dla istniejących"),
  to: z.string().nullable().describe("dla przejecie: id stanowiska, które przejmuje obowiązki; inaczej null"),
  year: z.number().int().describe("rok 2027–2034"),
  count: z.number().int().describe("liczba miejsc, 1–3"),
  project: z.string().nullable().describe("nazwa projektu rozwojowego dla nowych miejsc albo null"),
  title: z.string().describe("krótki tytuł zmiany"),
  why: z.string().describe("2 zdania: dlaczego, z odwołaniem do danych planu"),
  capex: z.number().nullable().describe("orientacyjny koszt jednorazowy w zł (automatyzacja, instalacja) albo null"),
});
const Schema = z.object({ propozycje: z.array(Item) });

const SYSTEM = `Jesteś doradcą dyrektora technicznego i kadr Cementowni Warta (Trębaczew koło Działoszyna): piec obrotowy do klinkieru, młyny surowca i cementu, centralna sterownia, laboratorium jakości, kamieniołom wapienia. Program „Zmiana Warty” planuje następców inżynierów odchodzących na emeryturę w latach 2027–2034.

Twoje zadanie: zaproponować zmiany w zespole inżynierskim, a nie tylko zastępstwa. Rodzaje:
- auto: miejsca nie zastępujemy, bo pracę przejmuje automatyzacja (realna w cementowni technologia, z kosztem),
- przejecie: obowiązki przejmuje inne stanowisko,
- redukcja: zespół maleje przez naturalne odejście, bez zwolnień,
- nowe: rozwój zakładu (paliwa alternatywne, cementy niskoemisyjne, odzysk ciepła, wychwyt CO₂, energia) wymaga nowych miejsc.

Zasady:
- Opieraj się na danych planu: lata odejść, brak mistrza, mało kandydatów, już przyjęte zmiany. Nie powtarzaj zmian, które już są na liście.
- Nie proponuj likwidacji stanowisk wymaganych prawem (inżynier górnik jako kierownik ruchu zakładu górniczego, osoby z uprawnieniami dozoru) ani takich, które obniżą bezpieczeństwo pracy pieca.
- auto, przejecie, redukcja dotyczą wyłącznie lat, w których na stanowisku ktoś odchodzi; liczba nie większa niż liczba odejść w tym roku.
- Podawaj realistyczne koszty w złotych; nie wymyślaj nazw firm ani dokładnych cen ofert.
- Pisz po polsku, krótko. Zaproponuj 3–4 zmiany, w tym co najmniej jedną nową (rozwój) i jedną, w której nie zastępujemy odejścia.`;

export async function suggestPlan(req: PlanRequest): Promise<Change[]> {
  const user = `Zespół inżynierski dziś: ${req.headcount} osób.

<stanowiska>
${req.positions.map((p) => `${p.id}: ${p.name} (${p.dept}); kierunki: ${p.fields.join(", ")}; mistrz: ${p.mentor ?? "brak"}; odejścia: ${JSON.stringify(p.out)}; już bez zastępstwa: ${JSON.stringify(p.cut)}; już nowe miejsca: ${JSON.stringify(p.add)}; kandydaci w programie: ${p.candidates}`).join("\n")}
</stanowiska>

<zmiany_na_liscie>
${req.changes.map((c) => `${c.status}: ${c.kind} ${c.pos} ${c.year}: ${c.title}`).join("\n") || "(brak)"}
</zmiany_na_liscie>`;
  let props: z.infer<typeof Schema>["propozycje"];
  if (process.env.OPENROUTER_API_KEY) {
    props = (await routerJson(SYSTEM, user, Schema)).propozycje;
  } else {
    const client = new Anthropic();
    const res = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      ...FALLBACK,
      output_config: { effort: "medium", format: betaZodOutputFormat(Schema) },
      system: SYSTEM,
      messages: [{ role: "user", content: user }],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) throw new Error("Model nie zwrócił propozycji.");
    props = res.parsed_output.propozycje;
  }
  const known = new Map(req.positions.map((p) => [p.id, p]));
  const stamp = Date.now();
  return props.flatMap((x, i): Change[] => {
    const year = Math.min(2034, Math.max(2027, x.year));
    const count = Math.min(3, Math.max(1, x.count));
    const pos = known.get(x.pos);
    if (x.kind !== "nowe") {
      // Bez zastępstwa tylko tam, gdzie w tym roku ktoś faktycznie odchodzi.
      if (!pos || !(pos.out[String(year)] > 0)) return [];
      if (x.kind === "przejecie" && (!x.to || !known.has(x.to))) return [];
    }
    const newPos = !pos && x.kind === "nowe" && x.newPosName
      ? { id: x.pos.replace(/[^a-z0-9]/g, "").slice(0, 12) || `n${i}`, name: x.newPosName, dept: x.newPosDept ?? "Produkcja", fields: x.newPosFields.length ? x.newPosFields : ["Automatyka"] }
      : undefined;
    if (x.kind === "nowe" && !pos && !newPos) return [];
    return [{
      id: `ai-${stamp}-${i}`, kind: x.kind, pos: newPos?.id ?? x.pos, year, count: x.kind === "nowe" ? count : Math.min(count, pos?.out[String(year)] ?? 1),
      to: x.kind === "przejecie" ? x.to ?? undefined : undefined, newPos, project: x.project ?? undefined, title: x.title, why: x.why, capex: x.capex ?? undefined, by: "ai",
    }];
  });
}
