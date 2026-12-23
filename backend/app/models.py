import uuid
from datetime import UTC, date, datetime
from enum import StrEnum
from typing import Any

from sqlalchemy import (
    JSON,
    Date,
    DateTime,
    Dialect,
    Enum,
    ForeignKey,
    LargeBinary,
    String,
    TypeDecorator,
    Unicode,
    UnicodeText,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

from app.domain.types import (
    Actor,
    CaseStatus,
    InvoiceStatus,
    Outcome,
    Party,
)


def utc_now() -> datetime:
    return datetime.now(UTC)


class UtcDateTime(TypeDecorator[datetime]):
    """Always returns aware UTC datetimes, because SQLite drops the offset."""

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        return value.astimezone(UTC) if value else None

    def process_result_value(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        if value is None:
            return None
        return value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)


def enum_column(enum: type[StrEnum]) -> Enum:
    return Enum(
        enum,
        native_enum=False,
        create_constraint=False,
        length=32,
        values_callable=lambda members: [member.value for member in members],
    )


class Base(DeclarativeBase):
    pass


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    order_number: Mapped[str] = mapped_column(String(32), unique=True)
    merchant_name: Mapped[str] = mapped_column(Unicode(120))
    customer_name: Mapped[str] = mapped_column(Unicode(120))
    customer_email: Mapped[str] = mapped_column(Unicode(254))
    item_name: Mapped[str] = mapped_column(Unicode(200))
    total_cents: Mapped[int]
    ordered_on: Mapped[date] = mapped_column(Date)


class DisputeCase(Base):
    __tablename__ = "dispute_cases"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    reference: Mapped[str] = mapped_column(String(16), unique=True)
    # Lets a customer open their own case without an account. Never shown in the workspace.
    access_token: Mapped[str] = mapped_column(String(64), unique=True)
    order_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("orders.id"), index=True)
    reason_code: Mapped[str] = mapped_column(String(32))
    status: Mapped[CaseStatus] = mapped_column(enum_column(CaseStatus), index=True)
    invoice_status: Mapped[InvoiceStatus] = mapped_column(enum_column(InvoiceStatus))
    description: Mapped[str] = mapped_column(UnicodeText)
    claimed_cents: Mapped[int]
    returned_on: Mapped[date] = mapped_column(Date)
    opened_at: Mapped[datetime] = mapped_column(UtcDateTime)
    updated_at: Mapped[datetime] = mapped_column(UtcDateTime)
    due_at: Mapped[datetime | None] = mapped_column(UtcDateTime)
    version: Mapped[int] = mapped_column()

    order: Mapped[Order] = relationship()
    documents: Mapped[list["Document"]] = relationship(order_by="Document.uploaded_at")
    analyses: Mapped[list["Analysis"]] = relationship(order_by="Analysis.started_at")
    decisions: Mapped[list["Decision"]] = relationship(order_by="Decision.decided_at")
    events: Mapped[list["AuditEvent"]] = relationship(order_by="AuditEvent.id")

    @property
    def current_analysis(self) -> "Analysis | None":
        """The latest check, unless files arrived after it started."""
        latest = self.analyses[-1] if self.analyses else None
        if latest and all(document.uploaded_at <= latest.started_at for document in self.documents):
            return latest
        return None

    # Two people deciding at once: the second write fails instead of silently winning.
    __mapper_args__ = {"version_id_col": version}  # noqa: RUF012


class Document(Base):
    __tablename__ = "documents"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    case_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("dispute_cases.id"), index=True)
    uploaded_by: Mapped[Party] = mapped_column(enum_column(Party))
    filename: Mapped[str] = mapped_column(Unicode(200))
    content_type: Mapped[str] = mapped_column(String(100))
    size_bytes: Mapped[int]
    content: Mapped[bytes] = mapped_column(LargeBinary, deferred=True)
    uploaded_at: Mapped[datetime] = mapped_column(UtcDateTime)


class Analysis(Base):
    """A finished evidence check. Checks that were cancelled or failed leave no row."""

    __tablename__ = "analyses"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    case_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("dispute_cases.id"), index=True)
    engine: Mapped[str] = mapped_column(String(64))
    started_at: Mapped[datetime] = mapped_column(UtcDateTime)
    finished_at: Mapped[datetime] = mapped_column(UtcDateTime)
    result: Mapped[dict[str, Any]] = mapped_column(JSON)


class Decision(Base):
    __tablename__ = "decisions"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    case_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("dispute_cases.id"), index=True)
    analysis_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("analyses.id"))
    outcome: Mapped[Outcome] = mapped_column(enum_column(Outcome))
    reply: Mapped[str] = mapped_column(UnicodeText)
    decided_at: Mapped[datetime] = mapped_column(UtcDateTime)

    analysis: Mapped[Analysis | None] = relationship()


class AuditEvent(Base):
    __tablename__ = "audit_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    case_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("dispute_cases.id"), index=True)
    at: Mapped[datetime] = mapped_column(UtcDateTime)
    actor: Mapped[Actor] = mapped_column(enum_column(Actor))
    summary: Mapped[str] = mapped_column(Unicode(500))
