# Zmiana Warty

Program następców Cementowni Warta: **rekrutacja planowana wstecz od emerytury**. Każde zwalniane stanowisko inżynierskie dostaje następcę z regionu, budowanego od studiów. Uczy go doświadczony inżynier (dobrowolny mistrz za dodatek), zanim odejdzie.

Ta gałąź to **szkielet front-endu na danych przykładowych** (`lib/mock.ts`). Nie ma bazy, logowania ani wysyłki wiadomości: pokazuje, jak produkt ma wyglądać i działać. Szkice wiadomości pisze AI (niżej).

```bash
npm install
npm run dev   # http://localhost:3000
npm run export  # statyczna wersja w out/ (działa z dowolnego katalogu)
```

## Agenci AI (Pydantic AI + OpenRouter)

Wiadomości piszą agenci [Pydantic AI](https://ai.pydantic.dev) w osobnym serwisie Pythona (`agents/`), domyślnie na modelu `z-ai/glm-5.3-flash` z OpenRouter. Front woła `/api/ai/<agent>` (trasa Next przekazuje zapytanie dalej), więc klucz nie trafia do przeglądarki.

```bash
cp agents/.env.example agents/.env   # wpisz OPENROUTER_API_KEY
npm run agents       # serwis na :8000 (uv sam instaluje zależności)
npm run dev          # w drugim terminalu
npm run agents:test  # testy walidatora szkiców (bez sieci)
```

Gdzie działa: „Sprawy do wysłania” (Popraw z AI, Krócej, Cieplej, Formalniej), wiadomości w profilu kandydata (szkic od zera, odpowiedź na wiadomość studenta, poprawa notatki w gotową wiadomość) oraz nowe sprawy z planu sukcesji i „Gdzie szukać”: pojawia się szablon, a agent w tle podmienia go na szkic pod osobę. Agent nie może wymyślać liczb (kwot, dat, godzin) spoza faktów: walidator odsyła taki szkic do poprawki, a braki trafiają do listy „do sprawdzenia”. Model zmienisz przez `WARTA_MODEL`. W wersji statycznej (`npm run export`) AI jest wyłączone i zostają szablony.

Docker lokalnie: `docker compose --env-file agents/.env up --build`.

Czat (`/api/ai/chat`) i szkice wiadomości (`/api/ai/draft`) łączą się z OpenRouter bezpośrednio z serwera Next.js. Wystarcza kontener `web` z `OPENROUTER_API_KEY` ustawionym **w czasie działania**; `WARTA_MODEL` jest opcjonalny. Przy `npm run dev` ustaw klucz w `.env.local` w katalogu głównym. Jeśli klucz skonfigurowano tylko w serwisie Python, szkice nadal korzystają z tego serwisu. Eksport statyczny nie obsługuje tras API.

Coolify: wybierz **Docker Compose**, plik `/compose.yaml`, i ustaw `OPENROUTER_API_KEY` w zmiennych środowiskowych wdrożenia. Domena wskazuje usługę `web` na porcie `3000`. Compose uruchamia też `agents`; główny `Dockerfile` uruchamia wyłącznie `web`. Po wdrożeniu sprawdź połączenie z terminala kontenera `web`:

```bash
node -e "fetch(process.env.WARTA_AGENTS_URL + '/health').then(r => r.json()).then(console.log)"
```

`ok: true` oznacza, że `agents` odpowiada i ma skonfigurowany klucz. Ten test nie wykonuje płatnego zapytania do modelu.

Nawigacja działa po `#` (np. `/#/tydzien`), więc całość to jedna strona.

## Ekrany

**Kadry i Zarząd**

| Ścieżka | Co pokazuje |
| --- | --- |
| `#/` | Plan sukcesji 2027–2034: pasek odejść na rok, stanowiska × lata (następca albo luka), ★ stanowiska priorytetowe, „kandydaci / miejsca”, ⏰ ostatni dzwonek na praktykę, licznik spraw. Klik w lukę: mistrz, kandydaci z okolicy, oferta praktyki i „Gdzie szukać” (mapa regionu: gdzie studiują / skąd pochodzą). „Sprawy do wysłania” to lista gotowych wiadomości pogrupowana po stanowiskach. |
| `#/pracownicy` | Aktualni pracownicy: import eksportu z systemu kadrowo-płacowego (.xlsx albo CSV), z którego bierzemy tylko stanowisko, dział, staż, umowę, rok urodzenia, płeć i prawo do wcześniejszej emerytury. Rok osiągnięcia wieku emerytalnego (60 K / 65 M, wcześniejsza 55 / 60) grupowany po stanowiskach i latach zasila plan sukcesji. Kadry ręcznie korygują rok (korekta przechodzi na kolejne eksporty po numerze ewidencyjnym), przypisują nowe nazwy stanowisk do planu i co kwartał wgrywają nowy eksport z podglądem zmian. |
| `#/kandydaci` | Jedna baza: według stanowisk (oś lat), według uczelni (konkurs, prowadzący, kroki, stypendia) i lista z filtrami; pełny profil z edycją, notatkami i ręczną zmianą kroku |
| `#/program` | Pilot 2027, kosztorys (z kosztem priorytetów), symulacja kosztu jednego inżyniera, KPI, odpowiedzi na pytania jury |

**Zmiany w zespole** (`#/` → zakładka „Zmiany w zespole”)

Plan nie musi zakładać, że każde odejście zastępujemy. Asystent proponuje zmiany z danych planu (lata odejść, brak mistrza, mało kandydatów, projekty rozwojowe): automatyzację zamiast zastępstwa, przejęcie obowiązków przez inne stanowisko, mniejszy zespół przez naturalne odejście albo nowe miejsca przy rozwoju zakładu (np. paliwa alternatywne, cementy niskoemisyjne). „Poproś AI o propozycje” (`POST /api/plan`, Claude) dokłada kolejne. Kadry przyjmują albo odrzucają propozycje i dodają własne zmiany ręcznie, także nowe stanowiska. Przyjęte zmiany od razu przeliczają plan: w tabeli zdjęte miejsca są przekreślone („−”), nowe zielone („+”), a kandydatów na nowe miejsca ocenia profil „Nowe stanowisko” z kryteriów dopasowania. Zmiany zdejmują tylko miejsca bez przypisanego następcy.

**Kryteria dopasowania** (`#/kryteria`)

Karta 10 kryteriów (0–10 pkt, wagi do 100) dla kandydata na zwalniane albo nowe stanowisko. Twarde dane liczy algorytm w przeglądarce: odległość w km, etap w programie, ocena opiekuna, uprawnienia, związek z regionem, rok dyplomu względem odejścia. Kryteria, które wymagają zrozumienia tekstu (kierunek a stanowisko, koło naukowe i projekty, zaangażowanie, motywacja z notatek), ocenia Claude (`claude-opus-5-5`) przez `POST /api/match` po kliknięciu „Oceń przez AI” w zakładce albo w szufladzie miejsca. Model wybiera poziom z opisów karty i podaje uzasadnienie oraz pytanie do rozmowy; wagi i opisy edytuje się w zakładce, a instrukcja dla modelu buduje się z nich na żywo. Bez klucza (albo w statycznym eksporcie) kryteria tekstowe są szacowane regułami i oznaczone „szac.”.

**Asystent AI w Wydarzeniach** (`#/wydarzenia` → zakładka „Asystent AI”)

Codziennie (domyślnie o 6:00 czasu polskiego) szuka okazji na wydarzenie: targi pracy i dni kariery na PŁ, AGH i PCz, konkursy i hackathony, jarmarki i festyny w miastach, z których pochodzą kandydaci, targi edukacyjne w liceach. Zapytania buduje z danych programu (`lib/scout/queries.ts`).

- **Z kluczem czatu (`OPENROUTER_API_KEY` w usłudze web)** asystent wyszukuje źródła przez OpenRouter (web search) i ocenia je modelem `WARTA_MODEL`. Zwraca link, termin, miasto i proponowane działanie. Wyszukiwania i tokeny są rozliczane na koncie OpenRouter.
- **Z kluczem Claude** szuka Claude (`claude-opus-5-5` z narzędziem web search Anthropic), a potem zamienia raport na listę okazji z datą, miastem, rodzajem wydarzenia i podpowiedzią, co zrobić. Koszt: kilkanaście wyszukiwań dziennie (ok. 0,01 USD za wyszukiwanie) plus tokeny.
- **Z serwisem agentów** (klucz OpenRouter w `agents/.env`, `npm run agents`) szuka przez OpenRouter: agent Pydantic AI z wyszukiwarką OpenRouter (paczki po 4 zapytania równolegle), a drugi agent zamienia raport na okazje. Zostają tylko okazje, których adres jest wśród źródeł zwróconych przez wyszukiwarkę.
- **Bez żadnego klucza** pyta DuckDuckGo (wersja HTML) i ocenia wyniki prostą regułą słów kluczowych. DuckDuckGo potrafi odmawiać automatycznych zapytań; asystent wtedy kończy przebieg i pokazuje to w zakładce (nie obchodzi zabezpieczeń).

„Zaplanuj” otwiera formularz wydarzenia wypełniony danymi z sygnału.

| Zmienna | Co robi |
| --- | --- |
| `ANTHROPIC_API_KEY` | Opcjonalny dostawca wyszukiwania dla instalacji z Claude. |
| `SCOUT_SCHEDULE` | `1` włącza codzienny harmonogram (domyślnie włączony w produkcji, wyłączony w `npm run dev`), `0` wyłącza. |
| `SCOUT_SEARCH` | `openrouter`, `claude` albo `ddg`: wymusza źródło wyników. Domyślnie: OpenRouter z kluczem w usłudze web, potem Claude, potem OpenRouter przez serwis agentów, na końcu DuckDuckGo. |
| `SCOUT_HOUR` | Godzina codziennego wyszukiwania, czas polski (domyślnie `6`). |
| `WARTA_SIGNALS` | Plik ze stanem asystenta (domyślnie `signals.json` obok `WARTA_DB`, lokalnie `data/signals.json`). |

Wyszukiwanie można też uruchomić ręcznie przyciskiem „Szukaj teraz” albo z crona: `curl -X POST http://localhost:3000/api/signals`. API i harmonogram to pliki `*.server.ts`, więc statyczny eksport (`npm run export`) je pomija.

**Widoki zewnętrzne (telefon)**

| Ścieżka | Kto |
| --- | --- |
| `#/zapis` | Student: zapis kodem QR, tylko pełnoletni |
| `#/student` | Student: oferty z datą i stawką, przyszłe stanowisko, jawna pensja |
| `#/ocena` | Opiekun praktyki: 3 pytania, w tym „Zatrudniłbyś?” |
| `#/uczelnia` | Prowadzący: wskazuje najlepszych z konkursu projektowego |

Wnioski z debaty, z której wyrósł ten kształt produktu, są w `docs/debata.md`.
