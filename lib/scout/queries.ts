import { PEOPLE, UNIS } from "@/lib/mock";

/**
 * Zapytania na dziś. Budowane z danych programu: uczelnie partnerskie, miasta, z których
 * pochodzą kandydaci, i pora roku (święta i wakacje to spotkania tam, skąd pochodzą).
 */
export function buildQueries(now = new Date()): string[] {
  const m = now.getMonth() + 1;
  const y = now.getFullYear();
  // Rok akademicki: od października szukamy już wiosennych targów następnego roku.
  const ay = m >= 10 ? y + 1 : y;
  const q: string[] = [];

  for (const [k, u] of Object.entries(UNIS)) {
    if (k === "Liceum") continue;
    q.push(`${u.name} targi pracy ${ay}`, `${u.name} dzień kariery inżyniera ${ay}`);
  }
  q.push(
    `konkurs studencki automatyka przemysłowa ${ay}`,
    `hackathon przemysłowy studenci inżynierowie ${ay}`,
    `ogólnopolska konferencja kół naukowych mechanika energetyka ${ay}`,
  );

  // Miasta, z których pochodzi najwięcej kandydatów (bez dużych miast akademickich).
  const homes = Object.entries(PEOPLE.reduce<Record<string, number>>((a, p) => ({ ...a, [p.home]: (a[p.home] ?? 0) + 1 }), {}))
    .filter(([c]) => !["Łódź", "Kraków", "Częstochowa", "Trębaczew"].includes(c))
    .sort((a, b) => b[1] - a[1]).slice(0, 4).map(([c]) => c);
  const season = m >= 10 || m <= 1 ? `jarmark świąteczny grudzień ${m >= 10 ? y : y - 1}` : m >= 5 && m <= 9 ? `festyn dni miasta lato ${y}` : `wydarzenia dla młodzieży ${y}`;
  for (const c of homes) q.push(`${c} ${season}`);
  for (const c of homes.slice(0, 2)) q.push(`${c} targi edukacyjne szkoły średnie ${ay}`);

  return q;
}
