FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.12 /uv /bin/uv
WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy PYDANTIC_AI_NO_BANNER=1

COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY warta_agents ./warta_agents

USER nobody
EXPOSE 8000
CMD ["/app/.venv/bin/uvicorn", "warta_agents.server:app", "--host", "0.0.0.0", "--port", "8000"]
