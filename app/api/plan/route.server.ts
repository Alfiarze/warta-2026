import Anthropic from "@anthropic-ai/sdk";
import { suggestPlan, type PlanRequest } from "@/lib/plan/suggest";
import { aiReady } from "@/lib/scout/assess";

// Plik ma rozszerzenie .server.ts: działa na serwerze, a statyczny eksport (EXPORT=1) go pomija.
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ ready: aiReady() });
}

/** Propozycje zmian w zespole od Claude na podstawie aktualnego planu. */
export async function POST(req: Request) {
  if (!aiReady()) return Response.json({ error: "Brak klucza ANTHROPIC_API_KEY na serwerze." }, { status: 503 });
  let body: PlanRequest;
  try {
    body = (await req.json()) as PlanRequest;
    if (!Array.isArray(body?.positions) || !Array.isArray(body.changes)) throw new Error();
  } catch {
    return Response.json({ error: "Złe dane wejściowe." }, { status: 400 });
  }
  try {
    return Response.json({ changes: await suggestPlan(body) });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return Response.json({ error: "Limit zapytań do AI, spróbuj za chwilę." }, { status: 429 });
    if (e instanceof Anthropic.APIError) return Response.json({ error: `Błąd AI (${e.status}).` }, { status: 502 });
    console.error("[plan zmian]", e);
    return Response.json({ error: "Nie udało się przygotować propozycji." }, { status: 500 });
  }
}
