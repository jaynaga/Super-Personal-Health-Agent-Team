FROM ghcr.io/astral-sh/uv:0.9.17 AS uv
FROM python:3.12-slim-bookworm

COPY --from=uv /uv /usr/local/bin/uv
WORKDIR /opt/star
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project
COPY app ./app
COPY scripts ./scripts

# Jacob's service uses relative .runtime paths. Running from the persistent
# volume keeps both SQLite and the one-call ledger across container restarts.
ENV PATH="/opt/star/.venv/bin:$PATH" \
    PYTHONPATH=/opt/star \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    LLM_MODE=mock \
    DEMO_MODE=true \
    STAR_CHATGPT_HOME=/data/.runtime/chatgpt \
    VOICE_CALL_ENABLED=false
WORKDIR /data
VOLUME ["/data"]
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s \
  CMD python -c "import os,urllib.request; urllib.request.urlopen('http://127.0.0.1:' + os.getenv('PORT', '8000') + '/health', timeout=4)" || exit 1
CMD ["sh", "-c", "exec uvicorn scripts.hosted:app --host 0.0.0.0 --port \"${PORT:-8000}\" --workers 1"]
