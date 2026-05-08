import pathlib
import unittest


ROOT = pathlib.Path(__file__).resolve().parents[2]
REQUIRED_SSE_DIRECTIVES = (
    "proxy_buffering off;",
    "proxy_cache off;",
    "proxy_read_timeout 1800s;",
    "proxy_http_version 1.1;",
    'proxy_set_header Connection "";',
    "add_header X-Accel-Buffering no;",
)


class SseProxyConfigTests(unittest.TestCase):
    def test_dev_and_prod_configs_disable_buffering_for_care_record_sse(self):
        for relative_path in (
            "nginx/conf.d/default.dev.conf",
            "nginx/conf.d/default.prod.conf",
        ):
            with self.subTest(config=relative_path):
                text = (ROOT / relative_path).read_text(encoding="utf-8")

                self.assertIn("location ~ ^/api/records/uploads/care-records/.*/events$", text)
                for directive in REQUIRED_SSE_DIRECTIVES:
                    self.assertIn(directive, text)


if __name__ == "__main__":
    unittest.main()
