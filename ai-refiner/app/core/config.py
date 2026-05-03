from __future__ import annotations

from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_env: str = "local"
    app_name: str = "ai-refiner"
    log_level: str = "INFO"

    kafka_enabled: bool = False
    kafka_bootstrap_servers: str = "localhost:9092"
    request_topic: str = "refine-request"
    result_topic: str = "refine-result"
    consumer_group: str = "ai-refiner"
    kafka_auto_offset_reset: str = "earliest"

    llm_provider: str = "gms"
    llm_model: str = "gpt-5-mini"
    gms_base_url: str = "https://gms.ssafy.io/gmsapi/api.openai.com/v1"
    gms_key: str = "change-me"
    llm_timeout_seconds: int = 30
    llm_max_retries: int = 2
    llm_retry_backoff_seconds: int = 2
    llm_concurrency: int = 8

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @field_validator("llm_provider")
    @classmethod
    def validate_llm_provider(cls, value: str) -> str:
        normalized = value.lower().strip()
        if normalized not in {"gms", "mock"}:
            raise ValueError("LLM_PROVIDER must be one of: gms, mock")
        return normalized

    @field_validator("kafka_auto_offset_reset")
    @classmethod
    def validate_offset_reset(cls, value: str) -> str:
        normalized = value.lower().strip()
        if normalized not in {"earliest", "latest"}:
            raise ValueError("KAFKA_AUTO_OFFSET_RESET must be earliest or latest")
        return normalized

    @field_validator("llm_concurrency")
    @classmethod
    def validate_llm_concurrency(cls, value: int) -> int:
        if value < 1:
            raise ValueError("LLM_CONCURRENCY must be greater than or equal to 1")
        return value


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
