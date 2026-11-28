import type { z } from "zod";
import { toJSONSchema } from "zod";
import { completion } from "./openrouter";

/**
 * Odpowiedź JSON z OpenRouter (ten sam klucz i model co czat i szkice), sprawdzona schematem zod.
 * Gdy model zwróci zły JSON, dostaje wskazówkę i próbuje jeszcze raz (najwyżej 3 razy).
 */
export async function routerJson<T extends z.ZodType>(system: string, user: string, schema: T, timeoutMs = 90_000): Promise<z.infer<T>> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("Brak OPENROUTER_API_KEY.");
  const messages: { role: string; content: string }[] = [
    { role: "system", content: `${system}\n\nOdpowiedz wyłącznie obiektem JSON zgodnym z tym schematem (bez komentarzy i bez Markdown):\n${JSON.stringify(toJSONSchema(schema))}` },
    { role: "user", content: user },
  ];
  const signal = AbortSignal.timeout(timeoutMs);
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await completion({ messages, response_format: { type: "json_object" } }, key, signal);
    if (!r.ok) throw new RouterError(r.status);
    const body = await r.json();
    const content: unknown = body?.choices?.[0]?.message?.content;
    const text = typeof content === "string" ? content.replace(/^```(?:json)?\s*|\s*```$/g, "") : "";
    let value: unknown = null;
    try { value = JSON.parse(text); } catch { /* poprawka niżej */ }
    const parsed = schema.safeParse(value);
    if (parsed.success) return parsed.data;
    messages.push({ role: "assistant", content: text }, { role: "user", content: "To nie jest poprawny JSON według schematu. Zwróć cały obiekt jeszcze raz, poprawnie." });
  }
  throw new Error("Model nie zwrócił poprawnego JSON.");
}

export class RouterError extends Error {
  constructor(public status: number) {
    super({ 401: "OpenRouter odrzucił klucz API.", 402: "Brak środków na koncie OpenRouter.", 429: "Limit zapytań OpenRouter, spróbuj za chwilę." }[status] ?? `Błąd AI (OpenRouter ${status}).`);
  }
}
