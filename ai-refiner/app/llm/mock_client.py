from __future__ import annotations

from typing import Any


class MockLLMClient:
    async def refine(self, raw_data: dict[str, Any]) -> dict[str, str]:
        special_notes = raw_data.get("specialNotes", {})
        if not isinstance(special_notes, dict):
            return {}

        result: dict[str, str] = {}
        for key, value in special_notes.items():
            if isinstance(value, str) and value.strip():
                result[key] = f"[MOCK] {value.strip()}"
        return result

    async def close(self) -> None:
        return None

