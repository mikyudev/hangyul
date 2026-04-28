from __future__ import annotations

import json
from typing import Any

PROMPT_VERSION = "v1"

DEVELOPER_PROMPT = (
    "너는 요양기관 돌봄 기록을 보호자 친화적인 문장으로 정제하는 도우미다. "
    "의학적 사실을 임의로 추가하지 말고, 원문 의미를 유지한 채 쉽게 풀어서 써라."
)


def build_messages(raw_data: dict[str, Any]) -> list[dict[str, str]]:
    payload = json.dumps(raw_data, ensure_ascii=False)
    user_prompt = (
        "아래 원본 기록을 보호자가 이해하기 쉬운 한국어 안내 문장으로 정제해줘.\n"
        "추측 금지, 원문 범위 내에서만 작성해줘.\n\n"
        f"원본:\n{payload}"
    )
    return [
        {"role": "developer", "content": DEVELOPER_PROMPT},
        {"role": "user", "content": user_prompt},
    ]
