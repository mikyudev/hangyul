from __future__ import annotations

from datetime import datetime

from app.schemas.refine_message import (
    RefineRequestEnvelope,
    RefineRequestItem,
    RefineResultEnvelope,
    RefineResultItem,
    RefineResultSpecialNotes,
)

REFINE_FAILURE_REASON = "REFINE_PROCESSING_FAILED"


class RefineService:
    def __init__(self, llm_client: object) -> None:
        self._llm_client = llm_client

    async def refine_envelope(self, request: RefineRequestEnvelope) -> RefineResultEnvelope:
        results: list[RefineResultItem] = []

        for item in request.items:
            result_item = await self._refine_item(item)
            results.append(result_item)

        return RefineResultEnvelope(
            request_id=request.request_id,
            upload_id=self._resolve_upload_id(request),
            items=results,
        )

    async def _refine_item(self, item: RefineRequestItem) -> RefineResultItem:
        processed_at = datetime.now().astimezone()
        try:
            special_notes = await self._llm_client.refine(item.raw_data)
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
