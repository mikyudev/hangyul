from __future__ import annotations

try:
    from aiokafka import AIOKafkaConsumer
except Exception:  # noqa: BLE001
    AIOKafkaConsumer = None

from app.core.config import Settings


class KafkaRequestConsumer:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._consumer: AIOKafkaConsumer | None = None

    async def start(self) -> None:
        if AIOKafkaConsumer is None:
            raise RuntimeError("aiokafka is required when KAFKA_ENABLED=true")

        self._consumer = AIOKafkaConsumer(
            self._settings.request_topic,
            bootstrap_servers=self._settings.kafka_bootstrap_servers,
            group_id=self._settings.consumer_group,
            auto_offset_reset=self._settings.kafka_auto_offset_reset,
            enable_auto_commit=True,
        )
        await self._consumer.start()

    async def stop(self) -> None:
        if self._consumer is not None:
            await self._consumer.stop()
            self._consumer = None

    async def getmany(self, *, timeout_ms: int, max_records: int) -> dict:
        if self._consumer is None:
            return {}
        return await self._consumer.getmany(timeout_ms=timeout_ms, max_records=max_records)
