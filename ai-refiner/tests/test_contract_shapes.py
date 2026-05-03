import unittest


class ContractShapeTests(unittest.TestCase):
    def test_request_shape_uses_request_id_and_items(self):
        from app.schemas.refine_message import RefineRequestEnvelope

        payload = {
            "request_id": "req-001",
            "items": [
                {
                    "raw_record_id": 1,
                    "facility_id": 1,
                    "upload_id": 10,
                    "resident_id": 3,
                    "record_date": "2026-04-28",
                    "raw_data": {"note": "raw"},
                }
            ],
        }

        parsed = RefineRequestEnvelope.model_validate(payload)
        self.assertEqual(parsed.request_id, "req-001")
        self.assertEqual(len(parsed.items), 1)

    def test_result_shape_uses_request_id_and_items(self):
        from app.schemas.refine_message import RefineResultEnvelope

        payload = {
            "request_id": "req-001",
            "upload_id": 10,
            "items": [
                {
                    "raw_record_id": 1,
                    "status": "SUCCEEDED",
                    "special_notes": {
                        "physicalSupport": "Meal support is needed.",
                        "healthNursing": "Sleeping pattern changed.",
                    },
                    "failure_reason": None,
                    "processed_at": "2026-04-28T12:00:00+09:00",
                }
            ],
        }

        parsed = RefineResultEnvelope.model_validate(payload)
        self.assertEqual(parsed.request_id, "req-001")
        self.assertEqual(parsed.upload_id, 10)
        self.assertEqual(parsed.items[0].status, "SUCCEEDED")
        self.assertEqual(parsed.items[0].special_notes.physicalSupport, "Meal support is needed.")

    def test_request_shape_accepts_checkbox_tristate_payload(self):
        from app.schemas.refine_message import RefineRequestEnvelope

        payload = {
            "request_id": "req-002",
            "items": [
                {
                    "raw_record_id": 2,
                    "facility_id": 1,
                    "upload_id": 11,
                    "resident_id": 4,
                    "record_date": "2026-04-30",
                    "raw_data": {
                        "resident": {
                            "status": {
                                "independent": True,
                                "semiBedridden": False,
                                "bedridden": None,
                            },
                            "condition": {
                                "dementia": False,
                                "stroke": None,
                                "hypertension": True,
                            },
                        },
                        "specialNotes": {"physicalSupport": "Meal support needed"},
                    },
                }
            ],
        }

        parsed = RefineRequestEnvelope.model_validate(payload)
        resident = parsed.items[0].raw_data["resident"]
        self.assertEqual(resident["status"]["independent"], True)
        self.assertEqual(resident["status"]["semiBedridden"], False)
        self.assertIsNone(resident["status"]["bedridden"])


if __name__ == "__main__":
    unittest.main()
