from __future__ import annotations

import asyncio
import json
import logging
from collections.abc import Iterable
from datetime import datetime
from typing import Any

from app.core.config import Settings
from app.kafka.consumer import KafkaRequestConsumer
from app.kafka.producer import KafkaResultProducer
from app.llm.gms_client import GMSClient
from app.llm.mock_client import MockLLMClient
from app.schemas.refine_message import (
    RefineRequestEnvelope,
    RefineResultEnvelope,
    RefineResultItem,
)
from app.services.refine_service import RefineService

logger = logging.getLogger(__name__)
INVALID_REQUEST_PAYLOAD_REASON = "INVALID_REQUEST_PAYLOAD"


class RefineWorker:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._consumer = KafkaRequestConsumer(settings)
        self._producer = KafkaResultProducer(settings)
        self._llm_client = self._build_llm_client(settings)
        self._service = RefineService(self._llm_client, settings.llm_concurrency)

        self._task: asyncio.Task | None = None
        self._stop_event = asyncio.Event()

    async def start(self) -> None:
        await self._consumer.start()
        await self._producer.start()
        self._task = asyncio.create_task(self._run_loop(), name="refine-worker-loop")
        logger.info(
            "Refine worker started (llm_provider=%s, llm_concurrency=%s)",
            self._settings.llm_provider,
            self._settings.llm_concurrency,
        )

    async def stop(self) -> None:
        self._stop_event.set()

        if self._task is not None:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass

        await self._consumer.stop()
        await self._producer.stop()
        await self._close_llm_client()

        logger.info("Refine worker stopped")

    async def _run_loop(self) -> None:
        while not self._stop_event.is_set():
            try:
                records_by_partition = await self._consumer.getmany(timeout_ms=1000, max_records=100)
                for records in records_by_partition.values():
                    await self._handle_records(records)
            except asyncio.CancelledError:
                raise
            except Exception:  # noqa: BLE001
                logger.exception("Unexpected worker loop error")
                await asyncio.sleep(1)

    async def _handle_records(self, records: Iterable[Any]) -> None:
        for record in records:
            await self._handle_record(record)

    async def _handle_record(self, record: Any) -> None:
        payload: dict[str, Any] | None = None
        try:
            decoded = record.value.decode("utf-8")
            payload = json.loads(decoded)
            request = RefineRequestEnvelope.model_validate(payload)

            logger.info(
                "Processing refine request_id=%s item_count=%s",
                request.request_id,
                len(request.items),
            )

            async for result in self._service.refine_item_envelopes(request):
                await self._safe_send_result(result)
        except Exception:  # noqa: BLE001
            logger.exception("Failed to process request message")
            fallback = self._build_failed_result_from_invalid_payload(payload)
            if fallback is not None:
                await self._safe_send_result(fallback)

    async def _safe_send_result(self, result: RefineResultEnvelope) -> None:
        try:
            await self._producer.send_result(result)
        except Exception:  # noqa: BLE001
            logger.exception(
                "Failed to publish result request_id=%s item_count=%s",
                result.request_id,
                len(result.items),
            )

    @staticmethod
    def _build_failed_result_from_invalid_payload(
        payload: dict[str, Any] | None,
    ) -> RefineResultEnvelope | None:
        if not isinstance(payload, dict):
            return None

        request_id = payload.get("request_id")
        items = payload.get("items")

        if not isinstance(request_id, str) or not isinstance(items, list):
            return None
        upload_id = RefineWorker._extract_upload_id(items)
        if upload_id is None:
            return None

        result_items: list[RefineResultItem] = []
        for item in items:
            if not isinstance(item, dict):
                continue
            raw_record_id = item.get("raw_record_id")
            if not isinstance(raw_record_id, int):
                continue
            result_items.append(
                RefineResultItem(
                    raw_record_id=raw_record_id,
                    status="FAILED",
                    special_notes=None,
                    failure_reason=INVALID_REQUEST_PAYLOAD_REASON,
                    processed_at=datetime.now().astimezone(),
                )
            )

        if not result_items:
            return None

        return RefineResultEnvelope(request_id=request_id, upload_id=upload_id, items=result_items)

    @staticmethod
    def _extract_upload_id(items: list[Any]) -> int | None:
        first_upload_id: int | None = None
        for item in items:
            if not isinstance(item, dict):
                continue
            upload_id = item.get("upload_id")
            if not isinstance(upload_id, int):
                continue
            if first_upload_id is None:
                first_upload_id = upload_id
                continue
            if upload_id != first_upload_id:
                return None
        return first_upload_id

    @staticmethod
    def _build_llm_client(settings: Settings) -> object:
        if settings.llm_provider == "mock":
            return MockLLMClient()

        if settings.llm_provider == "gms":
            if not settings.gms_key or settings.gms_key.strip() in {"", "change-me", "<PASTE_GMS_KEY_HERE>"}:
                raise ValueError("GMS_KEY is required when LLM_PROVIDER=gms")

            return GMSClient(
                base_url=settings.gms_base_url,
                api_key=settings.gms_key,
                model=settings.llm_model,
                timeout_seconds=settings.llm_timeout_seconds,
                max_retries=settings.llm_max_retries,
                retry_backoff_seconds=settings.llm_retry_backoff_seconds,
            )

        raise ValueError("Unsupported LLM_PROVIDER")

    async def _close_llm_client(self) -> None:
        close_fn = getattr(self._llm_client, "close", None)
        if callable(close_fn):
            await close_fn()
