/**
 * Start serwera: włącza codzienne wyszukiwanie sygnałów pod wydarzenia.
 * Domyślnie działa w produkcji (next start / Docker). W dev włącz SCOUT_SCHEDULE=1, wyłącz SCOUT_SCHEDULE=0.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const on = process.env.SCOUT_SCHEDULE ?? (process.env.NODE_ENV === "production" ? "1" : "0");
  if (on !== "1") return;
  const { startSchedule } = await import("./lib/scout/run");
  startSchedule();
}
