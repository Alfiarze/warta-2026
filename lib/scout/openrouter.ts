import { EVENT_TYPES } from "@/lib/mock";
import { context, type Verdict } from "./assess";

/**
 * Trzecie źródło: serwis agentów (agents/, Pydantic AI) szuka w sieci przez OpenRouter (web search)
 * i ocenia wyniki modelem z WARTA_MODEL. Ten sam klucz co szkice wiadomości; nie potrzebuje klucza Anthropic.
 */
const AGENTS_URL = process.env.WARTA_AGENTS_URL ?? "http://127.0.0.1:8000";

/** Czy serwis agentów działa i ma klucz OpenRouter. */
export async function agentsReady(): Promise<boolean> {
  try {
    const r = await fetch(`${AGENTS_URL}/health`, { signal: AbortSignal.timeout(2000), cache: "no-store" });
    return r.ok && Boolean(((await r.json()) as { ok?: boolean }).ok);
  } catch {
    return false;
  }
}

type Item = Omit<Verdict, "source" | "snippet" | "query">;

export async function searchWithOpenRouter(queries: string[], known: string[], today: string): Promise<{ verdicts: Verdict[]; searches: number; dropped: number }> {
  const r = await fetch(`${AGENTS_URL}/scout`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ queries, known: known.slice(-150), today, context: context(today), types: Object.keys(EVENT_TYPES) }),
    signal: AbortSignal.timeout(5 * 60 * 1000),
  });
  const body = (await r.json().catch(() => null)) as { signals?: Item[]; searches?: number; dropped?: number; detail?: string } | null;
  if (!r.ok || !body?.signals) throw new Error(`Wyszukiwanie przez OpenRouter: ${body?.detail ?? `HTTP ${r.status}`}`);
  return {
    verdicts: body.signals.map((v) => ({ ...v, source: v.title, snippet: "", query: "wyszukiwanie OpenRouter" })),
    searches: body.searches ?? 0,
    dropped: body.dropped ?? 0,
  };
}
