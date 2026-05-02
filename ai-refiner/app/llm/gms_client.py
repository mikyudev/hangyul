from __future__ import annotations

import asyncio
import json
from typing import Any

import httpx

from app.llm.prompts import build_messages


class GMSClientError(RuntimeError):
    pass


class GMSClient:
    def __init__(
        self,
        *,
        base_url: str,
        api_key: str,
        model: str,
        timeout_seconds: int,
        max_retries: int,
        retry_backoff_seconds: int,
    ) -> None:
        self._endpoint = f"{base_url.rstrip('/')}/chat/completions"
        self._api_key = api_key
        self._model = model
        self._timeout_seconds = timeout_seconds
        self._max_retries = max_retries
        self._retry_backoff_seconds = retry_backoff_seconds
        self._client = httpx.AsyncClient(timeout=timeout_seconds)

    async def refine(self, raw_data: dict[str, Any]) -> dict[str, str]:
        body = {
            "model": self._model,
            "messages": build_messages(raw_data),
        }
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self._api_key}",
        }

        total_attempts = 1 + max(self._max_retries, 0)
        last_error: Exception | None = None

        for attempt in range(total_attempts):
            try:
                response = await self._client.post(self._endpoint, json=body, headers=headers)
                response.raise_for_status()
                payload = response.json()
                text = self._extract_text(payload)
                if not text:
                    raise GMSClientError("LLM returned empty content")
                return self._parse_special_notes(text)
            except Exception as exc:  # noqa: BLE001
                last_error = exc
                if attempt == total_attempts - 1:
                    break
                delay = self._retry_backoff_seconds * (attempt + 1)
                await asyncio.sleep(delay)

        raise GMSClientError(f"GMS request failed after retries: {last_error}")

    async def close(self) -> None:
        await self._client.aclose()

    @staticmethod
    def _extract_text(payload: dict[str, Any]) -> str:
        try:
            return str(payload["choices"][0]["message"]["content"]).strip()
        except Exception as exc:  # noqa: BLE001
            raise GMSClientError("Unexpected GMS response schema") from exc

    @staticmethod
    def _parse_special_notes(text: str) -> dict[str, str]:
        normalized = text.strip()
        if normalized.startswith("```"):
            normalized = normalized.strip("`")
            if normalized.startswith("json"):
                normalized = normalized[4:].strip()

        parsed = json.loads(normalized)
        if not isinstance(parsed, dict):
            raise GMSClientError("LLM special notes response must be a JSON object")

        special_notes: dict[str, str] = {}
        for key in ("physicalSupport", "cognitiveCommunication", "healthNursing", "functionalRecovery"):
            value = parsed.get(key)
            if isinstance(value, str) and value.strip():
                special_notes[key] = value.strip()

        return special_notes
