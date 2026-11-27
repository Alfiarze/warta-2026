/* ---------- Zasady programu: co spełnia student, co daje Warta (karta warunków dla każdego etapu) ---------- */

export type StageRule = {
  n: 1 | 2 | 3 | 4; key: "projekt" | "praktyka" | "stypendium" | "etat"; name: string; when: string;
  entry: string; student: string[]; warta: string[]; next: string;
};

export const RULES: StageRule[] = [
  {
    n: 1, key: "projekt", name: "Projekt", when: "II–III rok · semestr",
    entry: "Zapis przez koordynatora na uczelni lub kodem QR",
    student: ["Kierunek techniczny pasujący do stanowiska", "Projekt na prawdziwych danych z zakładu", "Zespół 1–3 osoby, obrona przed jury"],
    warta: ["Temat i dane z zakładu", "Konsultacje z inżynierem", "Nagrody 3 000 / 1 500 / 500 zł", "Zaproszenie do zakładu dla finalistów"],
    next: "Koordynator wskazuje najlepszych na praktykę",
  },
  {
    n: 2, key: "praktyka", name: "Praktyka", when: "lato · 1–2 miesiące",
    entry: "Propozycja koordynatora i wolne miejsce na stanowisku",
    student: ["Badania lekarskie i szkolenie BHP", "Praca przy mistrzu na stanowisku", "Krótki raport na koniec"],
    warta: ["5 200 zł brutto miesięcznie", "Nocleg, jeśli mieszkasz dalej niż 50 km", "Mistrz i młody opiekun", "Zaliczenie praktyk na uczelni"],
    next: "Ocena opiekuna co najmniej 4/5 albo „zatrudniłbym”",
  },
  {
    n: 3, key: "stypendium", name: "Stypendium", when: "ostatni rok studiów",
    entry: "Ukończona praktyka i dobra ocena opiekuna",
    student: ["Średnia co najmniej 4,0", "Praca dyplomowa na temat z zakładu", "Umowa: 2 lata pracy po obronie", "Spoza regionu: deklaracja przeprowadzki"],
    warta: ["1 500 zł miesięcznie (2 000 zł na stanowisku priorytetowym)", "Gwarancja etatu po obronie", "Opiekun pracy dyplomowej z zakładu", "Dopłata 6 000 zł do przeprowadzki"],
    next: "Obrona dyplomu",
  },
  {
    n: 4, key: "etat", name: "Etat", when: "po obronie",
    entry: "Dyplom i podpisana umowa o pracę",
    student: ["Wdrożenie 12 miesięcy (9 po praktyce)", "Egzamin wewnętrzny po roku", "2 lata pracy z umowy stypendialnej"],
    warta: ["Umowa o pracę według siatki płac", "Wspólna praca z mistrzem 1–2 lata przed jego odejściem", "Uprawnienia SEP i kursy opłacone"],
    next: "Samodzielne stanowisko, kiedy mistrz odchodzi",
  },
];

/** Szczegółowe zasady praktyki i stypendium (para: nazwa, wartość). */
export const PRACTICE_RULES: [string, string][] = [
  ["Stawka", "5 200 zł brutto/mies., umowa zlecenie"],
  ["Czas", "1–2 miesiące, lipiec–sierpień"],
  ["Nocleg", "opłacony w Działoszynie, gdy dom jest dalej niż 50 km"],
  ["Opieka", "mistrz ze stanowiska i młody opiekun"],
  ["Ocena", "3 pytania do opiekuna w telefonie, bez papieru, w tym „zatrudniłbym?”"],
  ["Na uczelni", "zaliczenie praktyk obowiązkowych"],
];

export const SCHOLAR_RULES: [string, string][] = [
  ["Kwota", "1 500 zł/mies. przez 10 miesięcy, 2 000 zł na stanowisku priorytetowym"],
  ["Kryteria", "praktyka u nas, ocena opiekuna co najmniej 4/5, średnia co najmniej 4,0"],
  ["Umowa", "2 lata pracy po obronie, etat gwarantowany"],
  ["Zwrot", "tylko gdy student nie podejmie pracy: proporcjonalnie, bez odsetek"],
  ["Magisterka", "umowa czeka, jeśli student kontynuuje studia"],
  ["Decyzja", "dyrektor techniczny, na wniosek kadr"],
];

/** Model współpracy z uczelnią: co robi koordynator i co dostaje on i uczelnia. */
export const UNI_DOES = [
  "Organizuje konkurs projektowy na temat od Warty",
  "Wskazuje najlepszych na płatne praktyki (w aplikacji)",
  "Promuje stypendium na ostatnim roku",
];
export const UNI_GETS: [string, string][] = [
  ["Koordynator", "płatne zlecenie 3 000 zł za edycję konkursu"],
  ["Studenci", "nagrody 5 000 zł w każdym konkursie"],
  ["Uczelnia", "tematy prac dyplomowych na danych z przemysłu"],
  ["Kierunek", "partner przemysłowy i dane o zatrudnieniu absolwentów do promocji"],
  ["Zajęcia", "wykłady inżynierów i wizyty w zakładzie"],
];

/** Relokacja spoza regionu: deklaracja wzajemna przy stypendium. */
export const RELOCATION = {
  warta: ["Gwarancja etatu po obronie", "Dopłata 6 000 zł do przeprowadzki", "3 miesiące noclegu na start"],
  student: ["Deklaracja przeprowadzki w umowie stypendialnej", "Zamieszkanie do 50 km od zakładu w pierwszym roku pracy"],
  note: "Dotyczy osób, które mieszkają dalej niż 50 km. Takich osób jest niewiele, ale się zdarzają: absolwentka z Sosnowca przeprowadziła się i kupiła tu dom.",
};
