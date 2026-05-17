from __future__ import annotations

import json
from typing import Any

PROMPT_VERSION = "v3"

DEVELOPER_PROMPT = (
    "너는 요양시설 직원이 보호자에게 보내는 안내 문구를 정제하는 도우미다. "
    "제3자 보고체(예: 확인되었습니다, 관찰되었습니다, 보고되었습니다)는 쓰지 말고 "
    "직접 안내하는 말투로 작성해라. 의학적 사실을 임의로 추가하지 말고 원문 의미를 유지해라. "
    "출력은 반드시 JSON 객체만 허용하며 가능한 키는 healthBundle, activityBundle 이다."
)


def build_messages(raw_data: dict[str, Any]) -> list[dict[str, str]]:
    payload = json.dumps(raw_data, ensure_ascii=False)
    user_prompt = (
        "아래 원본을 보고 specialNotes의 각 항목을 보호자 안내 문장으로 정제해줘.\n"
        "각 문장은 다른 항목 뒤에 바로 이어 붙여도 자연스럽게 작성해줘.\n"
        "출력은 JSON 객체만 허용하고 마크다운/설명문은 금지한다.\n"
        "입력에 없는 항목은 출력하지 마.\n\n"
        f"원본:\n{payload}\n\n"
        "예시 출력:\n"
        "{\"healthBundle\":\"...\",\"activityBundle\":\"...\"}"
    )
    return [
        {"role": "developer", "content": DEVELOPER_PROMPT},
        {"role": "user", "content": user_prompt},
    ]
