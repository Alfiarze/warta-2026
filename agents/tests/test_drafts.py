"""Walidator szkicu bez sieci: FunctionModel udaje model i sprawdzamy, że błędne szkice wracają do poprawki."""

import pytest
from pydantic_ai.messages import ModelMessage, ModelResponse, RetryPromptPart, ToolCallPart, ToolReturnPart
from pydantic_ai.models.function import AgentInfo, FunctionModel

from warta_agents import drafts
from warta_agents.drafts import DraftRequest, Recipient, numbers

pytestmark = pytest.mark.anyio

REQ = DraftRequest(
    channel="SMS",
    purpose="Odpowiedź z terminem",
    recipient=Recipient(name="Igor Mazur", school="AGH", home="Działoszyn", km=5),
    facts=["Rozmowa 19.12 o 10:00"],
)


@pytest.fixture
def anyio_backend():
    return "asyncio"


def scripted(*texts: str):
    """Model, który kolejno zwraca podane treści i zapisuje, co dostał od walidatora."""
    retries: list[str] = []

    def fn(messages: list[ModelMessage], info: AgentInfo) -> ModelResponse:
        for part in messages[-1].parts:
            if isinstance(part, RetryPromptPart):
                retries.append(part.model_response())
            elif isinstance(part, ToolReturnPart):  # tak wraca ModelRetry z walidatora wyjścia
                retries.append(str(part.content))
        text = texts[min(len(retries), len(texts) - 1)]
        return ModelResponse(parts=[ToolCallPart(info.output_tools[0].name, {"text": text, "check": []})])

    return FunctionModel(fn), retries


async def run(model: FunctionModel):
    prompt = drafts.format_as_xml(REQ.model_dump(exclude_none=True), root_tag="zapytanie")
    deps = drafts.Deps(req=REQ, source=prompt + "\n" + "\n".join(drafts.PROGRAM_FACTS))
    return (await drafts.draft_agent.run(prompt, deps=deps, model=model)).output


def test_numbers_groups_thousands():
    assert numbers("5 200 zł i 1 500 zł, 19.12 o 10:00") == {"5200", "1500", "19", "12", "10", "0"}


async def test_good_draft_passes():
    model, retries = scripted("Cześć Igor, tu Dominika z Warty. Praktyka w laboratorium latem 2027 jest (5 200 zł brutto/mies.). Rozmowa 19.12 o 10:00?")
    out = await run(model)
    assert out.text.startswith("Cześć Igor") and retries == []


async def test_invented_number_is_sent_back():
    model, retries = scripted("Cześć Igor! Stawka 7 000 zł. Pasuje 19.12?", "Cześć Igor! Pasuje 19.12 o 10:00?")
    out = await run(model)
    assert "7000" in retries[0] and out.text == "Cześć Igor! Pasuje 19.12 o 10:00?"


async def test_too_long_sms_and_placeholder_are_sent_back():
    model, retries = scripted("x" * 400, "Cześć [imię]!", "Cześć Igor!")
    out = await run(model)
    assert "limit" in retries[0] and "[imię]" in retries[1] and out.text == "Cześć Igor!"
