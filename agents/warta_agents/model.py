"""Jeden model dla wszystkich agentów: OpenRouter, domyślnie GLM 5.3 Flash.

Klucz: OPENROUTER_API_KEY. Model można podmienić bez zmian w kodzie przez WARTA_MODEL.
"""

import os
from functools import cache

from pydantic_ai.models.openrouter import OpenRouterModel, OpenRouterModelSettings
from pydantic_ai.providers.openrouter import OpenRouterProvider

DEFAULT_MODEL = "z-ai/glm-5.3-flash"


def model_name() -> str:
    return os.getenv("WARTA_MODEL", DEFAULT_MODEL)


def has_key() -> bool:
    return bool(os.getenv("OPENROUTER_API_KEY"))


@cache
def get_model() -> OpenRouterModel:
    """Tworzony przy pierwszym użyciu, żeby serwis startował też bez klucza (wtedy /health mówi, czego brakuje)."""
    return OpenRouterModel(
        model_name(),
        provider=OpenRouterProvider(app_title="Zmiana Warty"),
        settings=OpenRouterModelSettings(
            temperature=0.4,
            max_tokens=4000,  # razem z tokenami rozumowania
            # GLM 5.3 Flash nie pozwala wyłączyć rozumowania; najniższy poziom wystarcza do krótkich wiadomości.
            openrouter_reasoning={"effort": "minimal", "exclude": True},
        ),
    )
