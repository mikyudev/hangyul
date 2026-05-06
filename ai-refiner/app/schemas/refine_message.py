from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class RefineRequestItem(BaseModel):
    model_config = ConfigDict(extra="forbid")

    raw_record_id: int
    facility_id: int
    upload_id: int
    resident_id: int
    record_date: str
    raw_data: dict[str, Any]


class RefineRequestEnvelope(BaseModel):
    model_config = ConfigDict(extra="forbid")

    request_id: str = Field(min_length=1)
    items: list[RefineRequestItem] = Field(min_length=1)


RefineStatus = Literal["SUCCEEDED", "FAILED"]


class RefineResultSpecialNotes(BaseModel):
    model_config = ConfigDict(extra="forbid")

    physicalSupport: str | None = None
    cognitiveCommunication: str | None = None
    healthNursing: str | None = None
    functionalRecovery: str | None = None


class RefineResultItem(BaseModel):
    model_config = ConfigDict(extra="forbid")

    raw_record_id: int
    status: RefineStatus
    special_notes: RefineResultSpecialNotes | None
    failure_reason: str | None
    processed_at: datetime


class RefineResultEnvelope(BaseModel):
    model_config = ConfigDict(extra="forbid")

    request_id: str = Field(min_length=1)
    upload_id: int
    items: list[RefineResultItem] = Field(min_length=1)
