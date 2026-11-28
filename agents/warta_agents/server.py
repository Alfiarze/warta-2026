"""HTTP dla agentów. Front (Next.js) woła go przez /api/ai/<agent>, więc klucz OpenRouter zostaje na serwerze.

Uruchomienie: npm run agents (albo: uv run uvicorn warta_agents.server:app --port 8000 w katalogu agents/).
"""

import logging
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic_ai.exceptions import ModelHTTPError, UnexpectedModelBehavior

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

from .chat import ChatRequest, Reply, answer  # noqa: E402
from .drafts import Draft, DraftRequest, write_draft  # noqa: E402
from .model import has_key, model_name  # noqa: E402
from .scout import ScoutRequest, ScoutResult, scout  # noqa: E402

log = logging.getLogger("warta_agents")
app = FastAPI(title="Zmiana Warty: agenci AI")


@app.get("/health")
def health() -> dict[str, object]:
    return {"ok": has_key(), "model": model_name(), "detail": None if has_key() else "Brak OPENROUTER_API_KEY."}


def _need_key() -> None:
    if not has_key():
        raise HTTPException(503, "Brak OPENROUTER_API_KEY w agents/.env.")


@app.post("/draft")
async def draft(req: DraftRequest) -> Draft:
    _need_key()
    try:
        return await write_draft(req)
    except ModelHTTPError as e:
        log.warning("OpenRouter %s: %s", e.status_code, e.body)
        raise HTTPException(502, f"OpenRouter odpowiedział błędem {e.status_code}.") from e
    except UnexpectedModelBehavior as e:
        log.warning("Model nie dał poprawnej wiadomości: %s", e)
        raise HTTPException(502, "Model nie napisał poprawnej wiadomości. Spróbuj jeszcze raz.") from e


@app.post("/scout")
async def scout_events(req: ScoutRequest) -> ScoutResult:
    """Wyszukiwanie okazji na wydarzenia (woła je serwer Next z lib/scout, nie przeglądarka)."""
    _need_key()
    try:
        return await scout(req)
    except ModelHTTPError as e:
        log.warning("OpenRouter %s: %s", e.status_code, e.body)
        raise HTTPException(502, f"OpenRouter odpowiedział błędem {e.status_code}.") from e
    except UnexpectedModelBehavior as e:
        log.warning("Asystent nie dał poprawnej listy: %s", e)
        raise HTTPException(502, "Model nie zwrócił poprawnej listy okazji.") from e


@app.post("/chat")
async def chat(req: ChatRequest) -> Reply:
    if not has_key():
        raise HTTPException(503, "Brak OPENROUTER_API_KEY w agents/.env.")
    try:
        return await answer(req)
    except (ModelHTTPError, UnexpectedModelBehavior) as e:
        raise HTTPException(502, "Nie udało się uzyskać odpowiedzi AI. Spróbuj ponownie.") from e
