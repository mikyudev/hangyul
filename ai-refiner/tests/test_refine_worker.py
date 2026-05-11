import json
import unittest
from datetime import datetime

from app.schemas.refine_message import RefineResultEnvelope, RefineResultItem, RefineResultSpecialNotes
from app.workers.refine_worker import RefineWorker


class _Record:
    def __init__(self, payload):
        self.value = json.dumps(payload).encode("utf-8")


class _StreamingRefineService:
    def __init__(self):
        self.requests = []

    async def refine_item_envelopes(self, request):
        self.requests.append(request)
        for item in request.items:
            yield RefineResultEnvelope(
                request_id=request.request_id,
                upload_id=item.upload_id,
                items=[
                    RefineResultItem(
                        raw_record_id=item.raw_record_id,
                        status="SUCCEEDED",
                        special_notes=RefineResultSpecialNotes(physicalSupport=f"refined-{item.raw_record_id}"),
                        failure_reason=None,
                        processed_at=datetime.now().astimezone(),
                    )
                ],
            )


class RefineWorkerTests(unittest.IsolatedAsyncioTestCase):
    async def test_handle_record_publishes_each_refined_item_as_its_own_result(self):
        service = _StreamingRefineService()
        published = []
        worker = RefineWorker.__new__(RefineWorker)
        worker._service = service

        async def capture_result(result):
            published.append(result)

        worker._safe_send_result = capture_result

        await worker._handle_record(
            _Record(
                {
                    "request_id": "req-stream",
                    "items": [
                        {
                            "raw_record_id": 1,
                            "facility_id": 1,
                            "upload_id": 10,
                            "resident_id": 20,
                            "record_date": "2026-05-01",
                            "raw_data": {"specialNotes": {"physicalSupport": "note-1"}},
                        },
                        {
                            "raw_record_id": 2,
                            "facility_id": 1,
                            "upload_id": 10,
                            "resident_id": 21,
                            "record_date": "2026-05-01",
                            "raw_data": {"specialNotes": {"physicalSupport": "note-2"}},
                        },
                    ],
                }
            )
        )

        self.assertEqual(len(published), 2)
        self.assertEqual([len(result.items) for result in published], [1, 1])
        self.assertEqual([result.items[0].raw_record_id for result in published], [1, 2])


if __name__ == "__main__":
    unittest.main()
