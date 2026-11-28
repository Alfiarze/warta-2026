"""Asystent wydarzeń: szuka w sieci przez OpenRouter (web search) i zamienia wyniki na ocenione okazje.

Trzecie źródło dla lib/scout (obok Claude i DuckDuckGo), na tym samym kluczu OpenRouter co szkice wiadomości.
Dwa kroki, jak w ścieżce Claude: agent z wyszukiwarką pisze raport, drugi agent zamienia go na listę okazji.
"""

import asyncio
import re

from pydantic import BaseModel, Field
from pydantic_ai import Agent
from pydantic_ai.capabilities import WebSearch
from pydantic_ai.messages import ModelResponse
from pydantic_ai.native_tools import WebSearchTool

from .model import get_model

BATCH = 4  # zapytań na jednego agenta; paczki idą równolegle


class ScoutRequest(BaseModel):
    queries: list[str]
    known: list[str] = Field([], description="Źródła już widziane: pomijamy je.")
    today: str = Field(description="YYYY-MM-DD, czas polski.")
    context: str = Field(description="Opis programu, uczelni, regionu i rodzajów wydarzeń (z lib/scout/assess.ts).")
    types: list[str] = Field(description="Dozwolone rodzaje wydarzeń (EventType).")


class Item(BaseModel):
    url: str = Field(description="Adres źródła dokładnie tak, jak w raporcie.")
    relevant: bool = Field(description="Czy to konkretna, przyszła okazja dla Warty.")
    title: str = Field(description="Krótka nazwa okazji po polsku, np. „Akademickie Targi Pracy PŁ”.")
    date: str | None = Field(None, description="Data rozpoczęcia YYYY-MM-DD, jeśli źródło ją podaje; inaczej null.")
    dateText: str = Field(description="Termin słowami, np. „22 kwietnia 2027” albo „grudzień, data do sprawdzenia”.")
    city: str = Field(description="Miasto wydarzenia, w mianowniku.")
    type: str = Field(description="Rodzaj wydarzenia: jeden z dozwolonych.")
    score: int = Field(description="1–5: jak bardzo warto (5 = pewna okazja do spotkania studentów potrzebnych kierunków).")
    why: str = Field(description="Jedno zdanie: dlaczego to okazja dla Warty.")
    action: str = Field(description="Jedno zdanie: co konkretnie zrobić i do kiedy.")


class Judged(BaseModel):
    signals: list[Item]


class ScoutResult(BaseModel):
    signals: list[Item]
    searches: int
    dropped: int = Field(0, description="Okazje odrzucone, bo ich adresu nie było w wynikach wyszukiwania.")


search_agent = Agent(
    output_type=str,
    name="scout_search",
    defer_model_check=True,
    capabilities=[
        WebSearch(
            native=WebSearchTool(
                user_location={"country": "PL", "timezone": "Europe/Warsaw"},
                max_uses=BATCH + 3,
                provider_settings={"openrouter": {"max_results": 5}},
            )
        )
    ],
)

judge_agent = Agent(output_type=Judged, name="scout_judge", defer_model_check=True, retries=2)

_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def _norm(url: str) -> str:
    return re.sub(r"^https?://(www\.)?", "", url).split("#")[0].rstrip("/").lower()


async def _search(req: ScoutRequest, queries: list[str]) -> tuple[str, int, set[str]]:
    prompt = f"""Przeszukaj sieć pod kątem okazji dla Warty. Wykonaj po jednym wyszukiwaniu na każde zapytanie
(możesz je doprecyzować), a gdy wynik wygląda obiecująco, doszukaj szczegółów.

Zapytania:
{chr(10).join(f"- {q}" for q in queries)}

Te źródła już znamy, pomiń je:
{chr(10).join(req.known[-150:]) or "(brak)"}

Na koniec wypisz każdą znalezioną okazję jako osobny akapit: adres źródła (dokładnie z wyników), nazwa wydarzenia,
termin, miejsce i co źródło o nim mówi (2–3 zdania). Pomiń wyniki, które nie są okazjami. Nie wymyślaj adresów."""
    result = await search_agent.run(prompt, instructions=req.context, model=get_model())
    searches, cited = 0, set[str]()
    for m in result.all_messages():
        if not isinstance(m, ModelResponse):
            continue
        d = m.provider_details or {}
        searches += (d.get("server_tool_use") or {}).get("web_search_requests") or 0
        for a in d.get("annotations") or []:
            if url := (a.get("url_citation") or {}).get("url"):
                cited.add(_norm(url))
    # Adresy, które naprawdę zwróciła wyszukiwarka: po nich sprawdzamy, że okazja nie jest zmyślona.
    return result.output, searches, cited


async def scout(req: ScoutRequest) -> ScoutResult:
    batches = [req.queries[i : i + BATCH] for i in range(0, len(req.queries), BATCH)]
    found = await asyncio.gather(*(_search(req, b) for b in batches))
    report = "\n\n".join(r for r, _, _ in found if r.strip())
    searches = sum(s for _, s, _ in found)
    if not report:
        return ScoutResult(signals=[], searches=searches)

    judged = await judge_agent.run(
        "Oto raport z wyszukiwania. Zamień każdą opisaną okazję na jeden obiekt; adres źródła przepisz z raportu.\n\n"
        + report,
        instructions=f"{req.context}\n\nDozwolone rodzaje wydarzeń (pole type): {', '.join(req.types)}.",
        model=get_model(),
    )
    cited = set().union(*(c for _, _, c in found))
    fallback = "region" if "region" in req.types else req.types[0]
    ok: list[Item] = []
    for it in judged.output.signals:
        u = _norm(it.url)
        # Źródło musi być wśród cytowanych wyników (albo podstroną/stroną nadrzędną jednego z nich).
        if not it.url.startswith("http") or not any(u == c or u.startswith(c + "/") or c.startswith(u + "/") for c in cited):
            continue
        ok.append(it.model_copy(update={
            "type": it.type if it.type in req.types else fallback,
            "date": it.date if it.date and _DATE.match(it.date) else None,
            "score": max(1, min(5, it.score)),
        }))
    return ScoutResult(signals=ok, searches=searches, dropped=len(judged.output.signals) - len(ok))
