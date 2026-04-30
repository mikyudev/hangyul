from __future__ import annotations

import json
from typing import Any

PROMPT_VERSION = "v1"

DEVELOPER_PROMPT = (
    "너는 요양기관 돌봄 기록의 특이사항을 보호자 친화적 문장으로 정제하는 도우미다. "
    "의학적 사실을 임의로 추가하지 말고, 원문 의미를 유지한 채 쉽게 풀어서 써라. "
    "반드시 JSON 객체만 출력하고, 가능한 키는 "
    "physicalSupport, cognitiveCommunication, healthNursing, functionalRecovery 이다."
)


def build_messages(raw_data: dict[str, Any]) -> list[dict[str, str]]:
    payload = json.dumps(raw_data, ensure_ascii=False)
    user_prompt = (
        "아래 원본을 보고 specialNotes의 각 항목을 보호자 안내 문장으로 정제해줘.\n"
        "출력은 JSON 객체만 허용하며 마크다운/설명문은 금지한다.\n"
        "입력에 없는 항목은 출력하지 마.\n\n"
        f"원본:\n{payload}\n\n"
        "예시 출력:\n"
        "{\"physicalSupport\":\"...\",\"healthNursing\":\"...\"}"
    )
    return [
        {"role": "developer", "content": DEVELOPER_PROMPT},
        {"role": "user", "content": user_prompt},
    ]
