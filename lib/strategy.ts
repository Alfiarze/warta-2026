/* ---------- Strategia komunikacji ze studentami ----------
 * Szkic dla kadr: do kogo mówimy, co mówimy, kiedy i jakim kanałem, kiedy robimy follow-up i jak to mierzymy.
 * Kadry dopasowują to do własnej praktyki; liczby w zakładce liczą się z danych aplikacji.
 */

export const BIG_IDEA = {
  line: "Twoje miejsce w Warcie już czeka. Blisko domu, z mistrzem, za pieniądze od pierwszej praktyki.",
  why: "Nie ogłaszamy „pracy w cementowni”. Pokazujemy konkretne stanowisko, osobę, która uczy, i drogę od konkursu do etatu. Młody inżynier z regionu nie musi wyjeżdżać do dużego miasta, żeby dobrze zarabiać i robić prawdziwy przemysł.",
};

export const PILLARS: { name: string; msg: string; proof: string[] }[] = [
  { name: "Konkretne miejsce i mistrz", msg: "„Za 3 lata zwalnia się miejsce automatyka. Uczy Andrzej, 28 lat przy sterownikach młynów.”", proof: ["Stanowisko i rok w ofercie", "Imię mistrza i jego staż", "Plan sukcesji jako dowód, że miejsce istnieje"] },
  { name: "Pieniądze od razu", msg: "„Płatna praktyka 5 200 zł brutto, potem stypendium 1 500 zł miesięcznie.”", proof: ["Kwoty zawsze wprost", "Nocleg dla przyjezdnych", "Kurs SEP opłacony"] },
  { name: "Blisko domu", msg: "„Pracujesz 6 km od domu, a nie 300 km od rodziny.”", proof: ["Odległość w kilometrach w każdej wiadomości", "Młodzi, którzy wrócili, jako twarze kampanii", "Autokar do domu na święta"] },
  { name: "Prawdziwy przemysł", msg: "„Twój projekt na konkurs liczy na danych z naszego młyna cementu.”", proof: ["Konkursy na danych zakładu", "Dzień otwarty: piec i centralna sterownia", "Temat pracy dyplomowej z zakładu"] },
];

export const PERSONAS: { name: string; who: string; cares: string; message: string; channel: string; avoid: string }[] = [
  { name: "Licealista z regionu", who: "klasa mat-fiz, 18+, Wieluń, Pajęczno, Działoszyn", cares: "jaki kierunek wybrać, czy po studiach będzie praca w okolicy", message: "„Wybierz automatykę albo energetykę: po studiach czeka na Ciebie miejsce 20 km od domu.”", channel: "lekcja w centralnej sterowni, dzień otwarty z rodzicami", avoid: "zbierania danych osób niepełnoletnich bez zgody rodzica" },
  { name: "Student I–II roku", who: "PŁ, AGH, PCz, pochodzi z regionu", cares: "pieniądze, ciekawy projekt do CV, powrót do domu na święta", message: "„Zrób projekt na danych z prawdziwego młyna i wygraj 3 000 zł.”", channel: "konkurs przez koordynatora, kod QR na targach, autokar na święta", avoid: "mówienia o etacie, zanim student zrobi pierwszy krok" },
  { name: "Student III–IV roku", who: "po konkursie, przed wyborem praktyki", cares: "płatna praktyka, realna odpowiedzialność, kto będzie uczył", message: "„Lato z Andrzejem przy sterownikach: 5 200 zł brutto i nocleg.”", channel: "propozycja koordynatora, wiadomość w aplikacji, telefon od kadr", avoid: "praktyki „do parzenia kawy” i ogólnych ofert" },
  { name: "Ostatni rok, spoza regionu", who: "dobry praktykant z Łodzi albo Krakowa", cares: "pewność etatu, mieszkanie, czy warto się przeprowadzić", message: "„Gwarantujemy etat po obronie i dopłacamy 6 000 zł do przeprowadzki.”", channel: "rozmowa z kadrami i mistrzem, umowa stypendialna", avoid: "naciskania; przeprowadzka to decyzja na lata" },
];

export const YEAR: { m: string; what: string[]; kind: "uczelnia" | "region" | "zaklad" | "decyzja" }[] = [
  { m: "paź", what: ["Targi pracy na PŁ, AGH, PCz", "Start konkursu projektowego"], kind: "uczelnia" },
  { m: "lis", what: ["Prelekcje inżynierów na uczelniach", "Zbieranie zgłoszeń do konkursu"], kind: "uczelnia" },
  { m: "gru", what: ["Autokar do domu na święta", "Święta w domu: spotkanie w Wieluniu"], kind: "region" },
  { m: "sty", what: ["Wyniki konkursu", "Wiadomość do każdego uczestnika"], kind: "decyzja" },
  { m: "lut", what: ["Miejsca praktyk widoczne dla koordynatorów", "Lekcje w szkołach średnich"], kind: "uczelnia" },
  { m: "mar", what: ["Propozycje koordynatorów", "Oferty praktyk do studentów"], kind: "decyzja" },
  { m: "kwi", what: ["Decyzje o praktykach do 30.04", "Prelekcje i targi wiosenne"], kind: "decyzja" },
  { m: "maj", what: ["Badania i BHP przed praktyką", "Dni otwarte z rodzicami"], kind: "zaklad" },
  { m: "cze", what: ["Dzień otwarty: piec i sterownia", "Ostatnie potwierdzenia praktyk"], kind: "zaklad" },
  { m: "lip", what: ["Płatne praktyki", "Spotkanie z mistrzem w pierwszym tygodniu"], kind: "zaklad" },
  { m: "sie", what: ["Praktyki, ocena opiekuna", "Wakacyjne spotkania w regionie"], kind: "region" },
  { m: "wrz", what: ["Decyzje o stypendiach", "Umowy stypendialne"], kind: "decyzja" },
];

export const FOLLOWUPS: { trigger: string; action: string; when: string; channel: string; example: string }[] = [
  { trigger: "Zapis kodem QR", action: "Powitanie z jedną konkretną ofertą", when: "tego samego dnia", channel: "aplikacja, e-mail", example: "„Cześć Ola! Dzięki za rozmowę na targach PCz. W marcu startuje konkurs na danych z naszego młyna, zapiszesz się?”" },
  { trigger: "Brak odpowiedzi", action: "Krótkie przypomnienie, potem przerwa", when: "po 7 dniach, potem najwyżej raz w miesiącu", channel: "aplikacja", example: "„Oferta jest aktualna do 15 grudnia. Wystarczy odpisać tutaj.”" },
  { trigger: "Udział w konkursie", action: "Gratulacje i zaproszenie na dzień otwarty", when: "do 3 dni po wynikach", channel: "e-mail, aplikacja", example: "„Gratulacje 2. miejsca! Pokażemy Ci młyn, na którego danych liczyłaś.”" },
  { trigger: "Propozycja koordynatora", action: "Oferta płatnej praktyki", when: "do 48 godzin", channel: "telefon, potem e-mail", example: "„Dr Lis poleciła Cię na praktykę w automatyce. 5 200 zł brutto, nocleg, uczy Andrzej.”" },
  { trigger: "Koniec praktyki", action: "Ocena opiekuna i rozmowa o stypendium", when: "do 2 tygodni", channel: "rozmowa, umowa", example: "„Andrzej ocenił Cię na 5/5. Porozmawiajmy o stypendium na ostatni rok.”" },
  { trigger: "Cisza ponad 2 miesiące", action: "Pytanie „czy nadal Cię to interesuje?” i kontakt z koordynatorem", when: "raz, potem archiwum po 24 miesiącach", channel: "aplikacja, koordynator", example: "„Nie chcemy zawracać głowy. Daj znać jednym słowem, czy dalej myślisz o Warcie.”" },
  { trigger: "Stypendysta", action: "Kontakt co kwartał: temat pracy, mistrz, plan wdrożenia", when: "co 3 miesiące", channel: "spotkanie, aplikacja", example: "„Jak idzie praca dyplomowa? Ryszard może pomóc z danymi z pieca.”" },
  { trigger: "Pochodzi z regionu, studiuje daleko", action: "Zaproszenie na święta i autokar", when: "4 tygodnie przed świętami", channel: "aplikacja, SMS", example: "„19 grudnia jedzie autokar z Łodzi do Wielunia. Zapisać Cię?”" },
];

export const RULES_DO = [
  "Zawsze konkret: stanowisko, rok, imię mistrza, kwota, kilometry od domu.",
  "Jeden konkret z historii osoby w każdej wiadomości (konkurs, praktyka, uczelnia).",
  "Każda wiadomość kończy się jednym prostym krokiem: zapisz się, potwierdź, odpisz.",
  "Odpowiedź kadr do 24 godzin, w okresie decyzji jeszcze tego samego dnia.",
  "Osobny kod QR na każde wydarzenie: wiemy, skąd przyszedł każdy kontakt.",
  "Twarzami kampanii są młodzi inżynierowie, którzy wrócili do regionu.",
];
export const RULES_DONT = [
  "Ogólniki: „dynamiczny zespół”, „atrakcyjne wynagrodzenie”.",
  "Więcej niż jeden kontakt w miesiącu z tą samą osobą (poza okresem decyzji).",
  "Obietnica etatu przed podpisaniem umowy stypendialnej.",
  "Dane osób niepełnoletnich bez zgody rodzica.",
  "Masowe maile bez personalizacji: lepiej mniej, ale do konkretnej osoby.",
];

export const CHANNELS: { name: string; for: string; how: string; often: string }[] = [
  { name: "Aplikacja Warty i kod QR", for: "wszyscy od pierwszego kontaktu", how: "oferty, wiadomości, czat z kadrami, zapis na wydarzenia", often: "na bieżąco, kontakt najwyżej raz w miesiącu" },
  { name: "Koordynator na uczelni", for: "studenci PŁ, AGH, PCz", how: "konkurs, wskazanie najlepszych, propozycje na praktyki", often: "co semestr" },
  { name: "Wydarzenia", for: "studenci i licealiści", how: "targi, prelekcje, dzień otwarty, Święta w domu", often: "według kalendarza roku" },
  { name: "Krótkie wideo w sieci", for: "licealiści i I–II rok", how: "„dzień z życia” młodego automatyka w sterowni, 30–60 sekund", often: "2 w miesiącu" },
  { name: "Szkoły średnie i rodzice", for: "klasy mat-fiz w regionie", how: "lekcja w centralnej sterowni, dzień otwarty z rodzicami", often: "co semestr" },
  { name: "Telefon i rozmowa", for: "decyzje: praktyka, stypendium, etat", how: "rozmowa kadr z mistrzem przy stole", often: "w momencie decyzji" },
];
