# Zmiana Warty

Program następców Cementowni Warta: **rekrutacja planowana wstecz od emerytury**. Każde zwalniane stanowisko inżynierskie dostaje następcę z regionu, budowanego od studiów. Uczy go doświadczony inżynier (dobrowolny mistrz za dodatek), zanim odejdzie.

Ta gałąź to **szkielet front-endu na danych przykładowych** (`lib/mock.ts`). Nie ma bazy, logowania ani wysyłki wiadomości: pokazuje, jak produkt ma wyglądać i działać.

```bash
npm install
npm run dev   # http://localhost:3000
npm run export  # statyczna wersja w out/ (działa z dowolnego katalogu)
```

Nawigacja działa po `#` (np. `/#/tydzien`), więc całość to jedna strona.

## Ekrany

**Kadry i Zarząd**

| Ścieżka | Co pokazuje |
| --- | --- |
| `#/` | Plan sukcesji 2027–2034: pasek odejść na rok, stanowiska × lata (następca albo luka), ★ stanowiska priorytetowe, „kandydaci / miejsca”, ⏰ ostatni dzwonek na praktykę, licznik spraw. Klik w lukę: mistrz, kandydaci z okolicy, oferta praktyki i „Gdzie szukać” (mapa regionu: gdzie studiują / skąd pochodzą). „Sprawy do wysłania” to lista gotowych wiadomości pogrupowana po stanowiskach. |
| `#/pracownicy` | Aktualni pracownicy: import eksportu z systemu kadrowo-płacowego (.xlsx albo CSV), z którego bierzemy tylko stanowisko, dział, staż, umowę, rok urodzenia, płeć i prawo do wcześniejszej emerytury. Rok osiągnięcia wieku emerytalnego (60 K / 65 M, wcześniejsza 55 / 60) grupowany po stanowiskach i latach zasila plan sukcesji. Kadry ręcznie korygują rok (korekta przechodzi na kolejne eksporty po numerze ewidencyjnym), przypisują nowe nazwy stanowisk do planu i co kwartał wgrywają nowy eksport z podglądem zmian. |
| `#/kandydaci` | Jedna baza: według stanowisk (oś lat), według uczelni (konkurs, prowadzący, kroki, stypendia) i lista z filtrami; pełny profil z edycją, notatkami i ręczną zmianą kroku |
| `#/program` | Pilot 2027, kosztorys (z kosztem priorytetów), symulacja kosztu jednego inżyniera, KPI, odpowiedzi na pytania jury |

**Widoki zewnętrzne (telefon)**

| Ścieżka | Kto |
| --- | --- |
| `#/zapis` | Student: zapis kodem QR, tylko pełnoletni |
| `#/student` | Student: oferty z datą i stawką, przyszłe stanowisko, jawna pensja |
| `#/ocena` | Opiekun praktyki: 3 pytania, w tym „Zatrudniłbyś?” |
| `#/uczelnia` | Prowadzący: wskazuje najlepszych z konkursu projektowego |

Wnioski z debaty, z której wyrósł ten kształt produktu, są w `docs/debata.md`.
