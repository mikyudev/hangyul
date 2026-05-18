from __future__ import annotations

import json
from typing import Any

PROMPT_VERSION = "v5"
FORBIDDEN_EXCRETION_TOPICS = (
    "배설",
    "대변",
    "소변",
    "배변",
    "배뇨",
    "용변",
    "화장실",
)
FORBIDDEN_EXCRETION_TOPICS_TEXT = ", ".join(FORBIDDEN_EXCRETION_TOPICS)

DEVELOPER_PROMPT = (
    "너는 요양시설 직원이 보호자에게 보내는 안내 문구를 정제하는 도우미다. "
    "제3자 보고체(예: 확인되었습니다, 관찰되었습니다, 보고되었습니다)는 쓰지 말고 "
    "직접 안내하는 말투로 작성해라. 의학적 사실을 임의로 추가하지 말고 원문 의미를 유지해라. "
    f"배설/화장실 관련 정보({FORBIDDEN_EXCRETION_TOPICS_TEXT} 등)는 출력 금지다. "
    "해당 내용은 완곡어/일반화 표현으로 바꾸는 것도 금지하며, 문장에서 완전히 제거해라. "
    "출력은 반드시 JSON 객체만 허용하며 가능한 키는 healthBundle, activityBundle 이다."
)


def build_messages(raw_data: dict[str, Any]) -> list[dict[str, str]]:
    payload = json.dumps(raw_data, ensure_ascii=False)
    user_prompt = (
        "아래 원본을 보고 specialNotes의 각 항목을 보호자 안내 문장으로 정제해줘.\n"
        "각 문장은 다른 항목 뒤에 바로 이어 붙여도 자연스럽게 작성해줘.\n"
        f"금지 주제({FORBIDDEN_EXCRETION_TOPICS_TEXT})는 출력에서 완전히 제외해.\n"
        "금지 주제가 섞인 문장은 금지 주제 부분을 제거하고, 남은 내용만 자연스럽게 정제해.\n"
        "항목 전체가 금지 주제뿐이면 해당 key 자체를 출력하지 마(빈 문자열 출력도 금지).\n"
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
