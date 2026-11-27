# Indeks Warty

Minimalny CRM sygnałów od studentów dla programu „Powrót do Warty”. Next.js (App Router, Server Actions) i SQLite (`better-sqlite3`), bez logowania.

## Uruchomienie

```bash
npm install
npm run dev        # http://localhost:3000
```

Produkcyjnie: `npm run build && npm start`.

## Dane

- Baza: `data/warta.db` (zmienna `WARTA_DB` zmienia ścieżkę). Tworzy się sama przy pierwszym uruchomieniu i dostaje dane przykładowe z projektu.
- Reset do danych przykładowych: zatrzymaj serwer i usuń `data/warta.db*`.
- Eksport studentów: `/api/export` (CSV, separator `;`).

## Ekrany

| Ścieżka | Co robi |
| --- | --- |
| `/` | Pulpit: etapy ścieżki, zadania (dodawanie, odhaczanie), najbliższe wydarzenia, ostatnie sygnały |
| `/studenci` | Lista z filtrami i wyszukiwarką, karta studenta, dodawanie studenta i sygnałów |
| `/studenci/[id]` | Profil: oś czasu, dane (edycja), praca i projekty, notatki, następny krok, zmiana poziomu, usunięcie danych |
| `/sciezka` | Tablica 6 poziomów, „Dalej” / „←” zapisuje zmianę poziomu jako sygnał |
| `/wydarzenia` | Mapa i lista wydarzeń, dodawanie wydarzenia |
| `/wydarzenia/[id]` | Goście, zaproszenia z Indeksu, przypomnienia, obecność (zapisuje sygnał, dzień otwarty → poziom 2) |
| `/uczelnie` | Uczelnie, zadania i tematy prac, wskazanie studenta przez prowadzącego (zapisuje sygnał) |
| `/stypendia` | Kandydaci z warunkami liczonymi z sygnałów, etapy umowy, podpisanie → poziom 5 |
| `/raporty` | Lejek, luka pokoleniowa, źródła pierwszego sygnału |

Status studenta liczy się sam: sygnał w ostatnich 90 dniach = „Aktywny”, starszy = „Do kontaktu” (poziom 2+) albo „Uśpiony”.
