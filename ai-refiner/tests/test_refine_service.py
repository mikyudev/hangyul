import asyncio
import time
import unittest

from app.schemas.refine_message import RefineRequestEnvelope
from app.services.refine_service import RefineService


class _StubLLMClient:
    def __init__(self, response):
        self.response = response
        self.calls = []

    async def refine(self, raw_data):
        self.calls.append(raw_data)
        return self.response


class _DelayedStubLLMClient:
    def __init__(self, delay_seconds: float):
        self.delay_seconds = delay_seconds
        self.calls = []

    async def refine(self, raw_data):
        self.calls.append(raw_data)
        await asyncio.sleep(self.delay_seconds)
        notes = raw_data.get("specialNotes", {})
        return notes


class RefineServiceTests(unittest.IsolatedAsyncioTestCase):
    async def test_refine_calls_llm_with_special_notes_only(self):
        llm = _StubLLMClient({"physicalSupport": "정제된 문장"})
        service = RefineService(llm)

        request = RefineRequestEnvelope.model_validate(
            {
                "request_id": "req-100",
                "items": [
                    {
                        "raw_record_id": 1,
                        "facility_id": 1,
                        "upload_id": 10,
                        "resident_id": 20,
                        "record_date": "2026-05-01",
                        "raw_data": {
                            "specialNotes": {
                                "physicalSupport": "  원문 특이사항  ",
                                "healthNursing": "",
                            },
                            "rawRecord": {"resident": {"name": "홍길동"}, "large": "x" * 1000},
                        },
                    }
                ],
            }
        )

        result = await service.refine_envelope(request)

        self.assertEqual(
            llm.calls,
            [{"specialNotes": {"physicalSupport": "원문 특이사항"}}],
        )
        self.assertEqual(result.items[0].status, "SUCCEEDED")
        self.assertEqual(result.items[0].special_notes.physicalSupport, "정제된 문장")

    async def test_refine_skips_llm_when_special_notes_empty(self):
        llm = _StubLLMClient({"physicalSupport": "should-not-be-used"})
        service = RefineService(llm)

        request = RefineRequestEnvelope.model_validate(
            {
                "request_id": "req-101",
                "items": [
                    {
                        "raw_record_id": 2,
                        "facility_id": 1,
                        "upload_id": 10,
                        "resident_id": 21,
                        "record_date": "2026-05-01",
                        "raw_data": {
                            "specialNotes": {
                                "physicalSupport": "   ",
                                "healthNursing": "",
                            },
                            "rawRecord": {"resident": {"name": "임꺽정"}, "large": "y" * 1000},
                        },
                    }
                ],
            }
        )

        result = await service.refine_envelope(request)

        self.assertEqual(llm.calls, [])
        self.assertEqual(result.items[0].status, "SUCCEEDED")
        self.assertIsNone(result.items[0].special_notes.physicalSupport)
        self.assertIsNone(result.items[0].special_notes.healthNursing)

    async def test_refine_processes_items_in_parallel_with_concurrency_limit(self):
        llm = _DelayedStubLLMClient(0.15)
        service = RefineService(llm, llm_concurrency=4)

        request = RefineRequestEnvelope.model_validate(
            {
                "request_id": "req-102",
                "items": [
                    {
                        "raw_record_id": idx,
                        "facility_id": 1,
                        "upload_id": 10,
                        "resident_id": 100 + idx,
                        "record_date": "2026-05-01",
                        "raw_data": {
                            "specialNotes": {"physicalSupport": f"원문-{idx}"},
                            "rawRecord": {"resident": {"name": f"대상자-{idx}"}},
                        },
                    }
                    for idx in range(1, 5)
                ],
            }
        )

        started = time.perf_counter()
        result = await service.refine_envelope(request)
        elapsed = time.perf_counter() - started

        self.assertEqual(len(llm.calls), 4)
        self.assertEqual([item.raw_record_id for item in result.items], [1, 2, 3, 4])
        # 순차면 약 0.6초(0.15 * 4), 병렬(동시성4)이면 약 0.15~0.3초 수준
        self.assertLess(elapsed, 0.45)


if __name__ == "__main__":
    unittest.main()
