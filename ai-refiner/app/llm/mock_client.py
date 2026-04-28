from __future__ import annotations

from typing import Any


class MockLLMClient:
    async def refine(self, raw_data: dict[str, Any]) -> str:
        preview = str(raw_data)
        if len(preview) > 120:
            preview = preview[:120] + "..."
        return f"[MOCK] 보호자 안내 문장: {preview}"

    async def close(self) -> None:
        return None
