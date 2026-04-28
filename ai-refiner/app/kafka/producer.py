from __future__ import annotations

import json

try:
    from aiokafka import AIOKafkaProducer
except Exception:  # noqa: BLE001
    AIOKafkaProducer = None

from app.core.config import Settings
from app.schemas.refine_message import RefineResultEnvelope


class KafkaResultProducer:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._producer: AIOKafkaProducer | None = None

    async def start(self) -> None:
        if AIOKafkaProducer is None:
            raise RuntimeError("aiokafka is required when KAFKA_ENABLED=true")

        self._producer = AIOKafkaProducer(
            bootstrap_servers=self._settings.kafka_bootstrap_servers,
        )
        await self._producer.start()

    async def stop(self) -> None:
        if self._producer is not None:
            await self._producer.stop()
            self._producer = None

    async def send_result(self, result: RefineResultEnvelope) -> None:
        if self._producer is None:
            raise RuntimeError("Kafka producer is not started")

        payload = json.dumps(result.model_dump(mode="json"), ensure_ascii=False).encode("utf-8")
        await self._producer.send_and_wait(self._settings.result_topic, payload)
