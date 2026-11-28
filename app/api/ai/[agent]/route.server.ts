/**
 * Most do serwisu agentów AI (Python, Pydantic AI + OpenRouter, katalog agents/).
 * Przeglądarka woła /api/ai/<agent>, a klucz OpenRouter zostaje w serwisie agentów.
 * W statycznej wersji (npm run export) tej trasy nie ma: AI jest wtedy wyłączone, zostają szablony.
 */

const AGENTS_URL = process.env.WARTA_AGENTS_URL ?? "http://127.0.0.1:8000";
const AGENTS = new Set(["draft", "chat"]);

export async function POST(req: Request, ctx: { params: Promise<{ agent: string }> }) {
  const { agent } = await ctx.params;
  if (!AGENTS.has(agent)) return Response.json({ detail: `Nie ma agenta „${agent}”.` }, { status: 404 });
  try {
    const r = await fetch(`${AGENTS_URL}/${agent}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: await req.text(),
      signal: AbortSignal.timeout(agent === "chat" ? 120_000 : 60_000),
    });
    return new Response(r.body, { status: r.status, headers: { "content-type": r.headers.get("content-type") ?? "application/json" } });
  } catch {
    return Response.json({ detail: "Serwis agentów AI nie działa (npm run agents)." }, { status: 503 });
  }
}
