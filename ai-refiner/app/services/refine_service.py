from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator
from datetime import datetime
from typing import Any

from app.schemas.refine_message import (
    RefineRequestEnvelope,
    RefineRequestItem,
    RefineResultEnvelope,
    RefineResultItem,
    RefineResultSpecialNotes,
)

REFINE_FAILURE_REASON = "REFINE_PROCESSING_FAILED"
TARGET_SPECIAL_NOTE_KEYS = (
    "physicalSupport",
    "cognitiveCommunication",
    "healthNursing",
    "functionalRecovery",
)


class RefineService:
    def __init__(self, llm_client: object, llm_concurrency: int = 1) -> None:
        self._llm_client = llm_client
        self._llm_semaphore = asyncio.Semaphore(max(1, llm_concurrency))

    async def refine_envelope(self, request: RefineRequestEnvelope) -> RefineResultEnvelope:
        results = await asyncio.gather(*(self._refine_item(item) for item in request.items))

        return RefineResultEnvelope(
            request_id=request.request_id,
            upload_id=self._resolve_upload_id(request),
            items=results,
        )

    async def refine_item_envelopes(
        self,
        request: RefineRequestEnvelope,
    ) -> AsyncIterator[RefineResultEnvelope]:
        upload_id = self._resolve_upload_id(request)
        tasks = [asyncio.create_task(self._refine_item(item)) for item in request.items]

        try:
            for completed in asyncio.as_completed(tasks):
                result_item = await completed
                yield RefineResultEnvelope(
                    request_id=request.request_id,
                    upload_id=upload_id,
                    items=[result_item],
                )
        finally:
            for task in tasks:
                if not task.done():
                    task.cancel()

    async def _refine_item(self, item: RefineRequestItem) -> RefineResultItem:
        processed_at = datetime.now().astimezone()
        try:
            special_notes_input = self._extract_special_notes(item.raw_data)
            if not special_notes_input:
                return RefineResultItem(
                    raw_record_id=item.raw_record_id,
                    status="SUCCEEDED",
                    special_notes=RefineResultSpecialNotes(),
                    failure_reason=None,
                    processed_at=processed_at,
                )

            async with self._llm_semaphore:
                special_notes = await self._llm_client.refine({"specialNotes": special_notes_input})
            return RefineResultItem(
                raw_record_id=item.raw_record_id,
                status="SUCCEEDED",
                special_notes=RefineResultSpecialNotes.model_validate(special_notes),
                failure_reason=None,
                processed_at=processed_at,
            )
        except Exception:  # noqa: BLE001
            return RefineResultItem(
                raw_record_id=item.raw_record_id,
                status="FAILED",
                special_notes=None,
                failure_reason=REFINE_FAILURE_REASON,
                processed_at=processed_at,
            )

    @staticmethod
    def _resolve_upload_id(request: RefineRequestEnvelope) -> int:
        first_upload_id = request.items[0].upload_id
        if any(item.upload_id != first_upload_id for item in request.items):
            raise ValueError("All request items must share the same upload_id")
        return first_upload_id

    @staticmethod
    def _extract_special_notes(raw_data: dict[str, Any]) -> dict[str, str]:
        special_notes_obj = raw_data.get("specialNotes")
        if not isinstance(special_notes_obj, dict):
            return {}

        extracted: dict[str, str] = {}
        for key in TARGET_SPECIAL_NOTE_KEYS:
            value = special_notes_obj.get(key)
            if isinstance(value, str):
                trimmed = value.strip()
                if trimmed:
                    extracted[key] = trimmed
        return extracted
