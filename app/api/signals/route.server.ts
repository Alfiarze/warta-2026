import { getState, runScout, setStatus } from "@/lib/scout/run";

// Plik ma rozszerzenie .server.ts: działa na serwerze, a statyczny eksport (EXPORT=1) go pomija.
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await getState());
}

/** Uruchom wyszukiwanie teraz. Odpowiada od razu; stan widać w GET (running). */
export async function POST() {
  const s = await getState();
  if (s.running) return Response.json({ error: "Wyszukiwanie już trwa." }, { status: 409 });
  runScout().catch((e) => console.error("[asystent]", e));
  return Response.json({ ...s, running: true }, { status: 202 });
}

/** Zmień status sygnału: { id, status: "new" | "planned" | "dismissed" }. */
export async function PATCH(req: Request) {
  const { id, status } = (await req.json()) as { id?: string; status?: string };
  if (!id || !["new", "planned", "dismissed"].includes(status ?? "")) return Response.json({ error: "Zły status" }, { status: 400 });
  await setStatus(id, status as "new");
  return Response.json(await getState());
}
