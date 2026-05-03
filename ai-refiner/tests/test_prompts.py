import unittest

from app.llm.prompts import DEVELOPER_PROMPT, build_messages


class PromptTests(unittest.TestCase):
    def test_developer_prompt_enforces_guardian_facing_tone(self):
        self.assertIn("요양시설", DEVELOPER_PROMPT)
        self.assertIn("보호자", DEVELOPER_PROMPT)
        self.assertIn("직접 안내", DEVELOPER_PROMPT)
        self.assertIn("제3자", DEVELOPER_PROMPT)
        self.assertIn("확인되었습니다/관찰되었습니다/보고되었습니다", DEVELOPER_PROMPT)

    def test_user_prompt_mentions_concatenation_safety(self):
        messages = build_messages(
            {
                "specialNotes": {"healthNursing": "원문"},
                "rawRecord": {"resident": {"name": "홍길동"}},
            }
        )

        self.assertEqual(messages[0]["role"], "developer")
        self.assertEqual(messages[1]["role"], "user")
        self.assertIn("이어 붙여", messages[1]["content"])
        self.assertIn("JSON 객체만", messages[1]["content"])


if __name__ == "__main__":
    unittest.main()
