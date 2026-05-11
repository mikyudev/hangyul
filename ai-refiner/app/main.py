from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.core.config import get_settings
from app.core.logging import configure_logging
from app.workers.refine_worker import RefineWorker


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    configure_logging(settings.log_level)

    app.state.worker = None

    if settings.kafka_enabled:
        worker = RefineWorker(settings)
        await worker.start()
        app.state.worker = worker

    try:
        yield
    finally:
        worker = app.state.worker
        if worker is not None:
            await worker.stop()


app = FastAPI(title="ai-refiner", lifespan=lifespan)


@app.get("/healthz")
async def healthz() -> dict[str, str | bool]:
    settings = get_settings()
    return {
        "status": "ok",
        "app_name": settings.app_name,
        "kafka_enabled": settings.kafka_enabled,
        "llm_provider": settings.llm_provider,
    }
