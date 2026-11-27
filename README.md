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
| `/wydarzenia` | Mapa Polski z wydarzeniami, dodawanie wydarzenia w dowolnym mieście z bazy |
| `/planowanie` | Gdzie studiują i skąd pochodzą osoby z Indeksu, sygnały z 12 mies., uczelnie bez kontaktów; ranking „gdzie jechać” z podpowiedzią i miastami „przy okazji”; dodawanie miejscowości |
| `/wydarzenia/[id]` | Goście, zaproszenia z Indeksu, przypomnienia, obecność (zapisuje sygnał, dzień otwarty → poziom 2), kod QR do zapisu |
| `/zapis` (`?w=id`) | Publiczny formularz dla studentów (bez menu CRM): tworzy studenta albo dopisuje sygnał po e-mailu, dodaje do gości, zakłada zadanie „Odezwij się” |
| `/uczelnie` | Uczelnie, zadania i tematy prac, wskazanie studenta przez prowadzącego (zapisuje sygnał) |
| `/stypendia` | Kandydaci z warunkami liczonymi z sygnałów, etapy umowy, podpisanie → poziom 5 |
| `/raporty` | Lejek, luka pokoleniowa, źródła pierwszego sygnału |

Każdy sygnał ma miejsce. Domyślnie: wizyta, praktyka i ocena → zakład; targi, projekt i temat → miasto uczelni; reszta → miejscowość rodzinna. Miasta i współrzędne są w tabeli `places` (start: ok. 75 miast, `lib/places.ts`). Kod QR prowadzi pod adres, pod którym otwarto aplikację, więc przy `localhost` działa tylko na tym komputerze.

Status studenta liczy się sam: sygnał w ostatnich 90 dniach = „Aktywny”, starszy = „Do kontaktu” (poziom 2+) albo „Uśpiony”.
