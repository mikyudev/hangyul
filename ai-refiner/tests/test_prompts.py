import unittest

from app.llm.prompts import DEVELOPER_PROMPT, build_messages


class PromptTests(unittest.TestCase):
    def test_developer_prompt_mentions_bundle_output_keys(self):
        self.assertIn("healthBundle", DEVELOPER_PROMPT)
        self.assertIn("activityBundle", DEVELOPER_PROMPT)
        self.assertIn("대변", DEVELOPER_PROMPT)
        self.assertIn("소변", DEVELOPER_PROMPT)
        self.assertIn("화장실", DEVELOPER_PROMPT)

    def test_user_prompt_mentions_bundle_keys_and_json_only_output(self):
        messages = build_messages(
            {
                "specialNotes": {"healthBundle": "raw"},
                "rawRecord": {"resident": {"name": "Alice"}},
            }
        )

        self.assertEqual(messages[0]["role"], "developer")
        self.assertEqual(messages[1]["role"], "user")
        self.assertIn("healthBundle", messages[1]["content"])
        self.assertIn("activityBundle", messages[1]["content"])
        self.assertIn("JSON", messages[1]["content"])
        self.assertIn("배변", messages[1]["content"])
        self.assertIn("화장실", messages[1]["content"])


if __name__ == "__main__":
    unittest.main()
