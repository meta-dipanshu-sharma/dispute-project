import uuid
from datetime import date, datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from pydantic.alias_generators import to_camel

from app.analysis.contract import AnalysisResult
from app.domain.types import (
    Actor,
    CaseStatus,
    InvoiceStatus,
    Outcome,
    Party,
)


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class ErrorOut(ApiModel):
    code: str
    message: str


class DemoOrderOut(ApiModel):
    order_number: str
    email: str
    item_name: str
    merchant_name: str
    total_cents: int


class DocumentOut(ApiModel):
    id: uuid.UUID
    filename: str
    content_type: str
    size_bytes: int
    uploaded_by: Party
    uploaded_at: datetime


class CustomerMessageOut(ApiModel):
    text: str
    sent_at: datetime


class CustomerDisputeOut(ApiModel):
    """What the customer may see: no findings, no draft and no audit log."""

    reference: str
    access_token: str
    status: CaseStatus
    invoice_status: InvoiceStatus
    order_number: str
    item_name: str
    merchant_name: str
    claimed_cents: int
    opened_at: datetime
    due_at: datetime | None
    documents: list[DocumentOut]
    messages: list[CustomerMessageOut]


class CaseSummaryOut(ApiModel):
    id: uuid.UUID
    reference: str
    status: CaseStatus
    customer_name: str
    merchant_name: str
    item_name: str
    claimed_cents: int
    opened_at: datetime
    due_at: datetime | None


class AnalysisOut(ApiModel):
    engine: str
    finished_at: datetime
    result: AnalysisResult


class DecisionOut(ApiModel):
    id: uuid.UUID
    outcome: Outcome
    reply: str
    # What the assistant wrote, to show what the person changed.
    draft_reply: str | None
    decided_at: datetime


class AuditEventOut(ApiModel):
    id: int
    at: datetime
    actor: Actor
    summary: str


class CaseDetailOut(CaseSummaryOut):
    version: int
    invoice_status: InvoiceStatus
    order_number: str
    order_total_cents: int
    ordered_on: date
    returned_on: date
    description: str
    documents: list[DocumentOut]
    analysis: AnalysisOut | None
    decisions: list[DecisionOut]
    events: list[AuditEventOut]


class DecisionIn(ApiModel):
    outcome: Outcome
    reply: Annotated[str, StringConstraints(strip_whitespace=True, min_length=20, max_length=5000)]
    case_version: int = Field(ge=1)
