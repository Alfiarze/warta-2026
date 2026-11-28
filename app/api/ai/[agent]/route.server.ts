/**
 * Czat korzysta z OpenRouter bezpośrednio na serwerze Next.js.
 * Szkice korzystają z tego samego klucza lub z serwisu Python, gdy klucz jest tylko tam.
 * W statycznej wersji (npm run export) tej trasy nie ma: AI jest wtedy wyłączone, zostają szablony.
 */

import { openRouterChat } from "@/lib/openrouter-chat";
import { openRouterDraft } from "@/lib/openrouter-draft";

const AGENTS_URL = process.env.WARTA_AGENTS_URL ?? "http://127.0.0.1:8000";
const AGENTS = new Set(["draft", "chat"]);

export async function POST(req: Request, ctx: { params: Promise<{ agent: string }> }) {
  const { agent } = await ctx.params;
  if (agent === "chat") return openRouterChat(req);
  if (agent === "draft" && process.env.OPENROUTER_API_KEY) return openRouterDraft(req, process.env.OPENROUTER_API_KEY);
  if (!AGENTS.has(agent)) return Response.json({ detail: `Nie ma agenta „${agent}”.` }, { status: 404 });
  try {
    const r = await fetch(`${AGENTS_URL}/${agent}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: await req.text(),
      signal: AbortSignal.timeout(60_000),
    });
    return new Response(r.body, { status: r.status, headers: { "content-type": r.headers.get("content-type") ?? "application/json" } });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return Response.json({ detail: "Przekroczono czas oczekiwania na odpowiedź AI. Spróbuj ponownie." }, { status: 504 });
    }
    return Response.json({ detail: "Nie można połączyć się z serwisem AI. Sprawdź, czy działa usługa agents i czy WARTA_AGENTS_URL wskazuje jej adres." }, { status: 503 });
  }
}
