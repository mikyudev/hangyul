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
    async def test_refine_calls_llm_with_bundled_special_notes_only(self):
        llm = _StubLLMClient({"healthBundle": "refined-health", "activityBundle": "refined-activity"})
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
                                "healthBundle": "  raw-health  ",
                                "activityBundle": "raw-activity",
                            },
                            "rawRecord": {"resident": {"name": "Alice"}, "large": "x" * 1000},
                        },
                    }
                ],
            }
        )

        result = await service.refine_envelope(request)

        self.assertEqual(
            llm.calls,
            [{"specialNotes": {"healthBundle": "raw-health", "activityBundle": "raw-activity"}}],
        )
        self.assertEqual(result.items[0].status, "SUCCEEDED")
        self.assertEqual(result.items[0].special_notes.healthNursing, "refined-health")
        self.assertEqual(result.items[0].special_notes.cognitiveCommunication, "refined-health")
        self.assertEqual(result.items[0].special_notes.physicalSupport, "refined-activity")
        self.assertEqual(result.items[0].special_notes.functionalRecovery, "refined-activity")

    async def test_refine_skips_llm_when_special_notes_empty(self):
        llm = _StubLLMClient({"healthBundle": "should-not-be-used"})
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
                                "healthBundle": "   ",
                                "activityBundle": "",
                            },
                            "rawRecord": {"resident": {"name": "Bob"}, "large": "y" * 1000},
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
                            "specialNotes": {"activityBundle": f"raw-{idx}"},
                            "rawRecord": {"resident": {"name": f"User-{idx}"}},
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
        self.assertLess(elapsed, 0.45)

    async def test_refine_generalizes_sensitive_bowel_urine_details(self):
        llm = _StubLLMClient(
            {
                "healthBundle": "식사 후 안정적이었습니다. 화장실 이용은 2회였습니다.",
                "activityBundle": "대변 1회 확인.",
            }
        )
        service = RefineService(llm)

        request = RefineRequestEnvelope.model_validate(
            {
                "request_id": "req-103",
                "items": [
                    {
                        "raw_record_id": 3,
                        "facility_id": 1,
                        "upload_id": 10,
                        "resident_id": 22,
                        "record_date": "2026-05-01",
                        "raw_data": {
                            "specialNotes": {
                                "healthBundle": "raw-health",
                                "activityBundle": "raw-activity",
                            },
                        },
                    }
                ],
            }
        )

        result = await service.refine_envelope(request)

        self.assertEqual(result.items[0].special_notes.healthNursing, "식사 후 안정적이었습니다.")
        self.assertEqual(
            result.items[0].special_notes.physicalSupport,
            "신체 상태와 일상 지원은 당일 상태에 맞춰 안정적으로 진행되었습니다.",
        )


if __name__ == "__main__":
    unittest.main()
