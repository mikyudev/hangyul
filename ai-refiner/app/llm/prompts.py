from __future__ import annotations

import json
from typing import Any

PROMPT_VERSION = "v2"

DEVELOPER_PROMPT = (
    "너는 요양시설에서 보호자에게 직접 안내 문구를 작성하는 도우미다. "
    "제3자가 보고하듯 말하지 말고, 시설이 보호자님께 부드럽게 알려주는 말투로 작성해라. "
    "'확인되었습니다/관찰되었습니다/보고되었습니다' 같은 제3자 보고형 표현은 쓰지 마라. "
    "'도와드렸습니다/진행했습니다/권해드렸습니다/하셨습니다'처럼 직접 안내 말투를 사용해라. "
    "의학적 사실을 임의로 추가하지 말고, 원문 의미를 유지한 채 쉽게 풀어서 써라. "
    "각 특이사항 문장은 다른 특이사항 뒤에 바로 이어 붙여도 어색하지 않게 작성해라. "
    "반드시 JSON 객체만 출력하고, 가능한 키는 "
    "physicalSupport, cognitiveCommunication, healthNursing, functionalRecovery 이다."
)


def build_messages(raw_data: dict[str, Any]) -> list[dict[str, str]]:
    payload = json.dumps(raw_data, ensure_ascii=False)
    user_prompt = (
        "아래 원본을 보고 specialNotes의 각 항목을 보호자 안내 문장으로 정제해줘.\n"
        "각 문장은 다른 항목 문장 뒤에 바로 이어 붙여도 자연스럽게 읽히게 작성해줘.\n"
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
