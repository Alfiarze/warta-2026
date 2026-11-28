export function completion(options: Record<string, unknown>, key: string, signal: AbortSignal) {
  return fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: process.env.WARTA_MODEL || "z-ai/glm-5.3-flash", reasoning: { effort: "minimal" }, ...options }),
    signal,
  });
}

export function completionError(status: number) {
  const details: Record<number, string> = { 401: "OpenRouter odrzucił klucz API.", 402: "Brak środków na koncie OpenRouter.", 429: "Osiągnięto limit OpenRouter. Spróbuj ponownie za chwilę." };
  return Response.json({ detail: details[status] ?? `OpenRouter zwrócił błąd HTTP ${status}.` }, { status: status === 429 ? 429 : 502 });
}
