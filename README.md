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
| `#/` | Plan sukcesji 2027–2034: stanowiska × lata, następca albo luka; klik w lukę → kandydaci z okolicy i oferta praktyki jednym kliknięciem |
| `#/tydzien` | Ten tydzień: 5 spraw z gotową wiadomością SMS lub e-mail |
| `#/nastepcy` | Jedna lista osób w programie, najpierw z okolicy |
| `#/program` | Pilot 2027, kosztorys ok. 302 tys. zł/rok, symulacja (koszt jednego inżyniera), KPI, odpowiedzi na pytania jury |

**Widoki zewnętrzne (telefon)**

| Ścieżka | Kto |
| --- | --- |
| `#/zapis` | Student: zapis kodem QR, tylko pełnoletni |
| `#/student` | Student: oferty z datą i stawką, przyszłe stanowisko, jawna pensja |
| `#/ocena` | Opiekun praktyki: 3 pytania, w tym „Zatrudniłbyś?” |
| `#/uczelnia` | Prowadzący: wskazuje najlepszych z konkursu projektowego |

Wnioski z debaty, z której wyrósł ten kształt produktu, są w `docs/debata.md`.
