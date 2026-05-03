import unittest

from app.core.config import Settings


class ConfigTests(unittest.TestCase):
    def test_llm_concurrency_has_default(self):
        settings = Settings()
        self.assertEqual(settings.llm_concurrency, 8)

    def test_llm_concurrency_must_be_positive(self):
        with self.assertRaises(ValueError):
            Settings(llm_concurrency=0)


if __name__ == "__main__":
    unittest.main()
