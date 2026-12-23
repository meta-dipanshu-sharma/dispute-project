"""Dispute rules as plain functions: no database, no framework and no AI."""

from dataclasses import dataclass
from datetime import date, datetime, timedelta

from app.domain.errors import ConflictError, InvalidRequestError
from app.domain.types import CaseStatus, InvoiceStatus, Outcome

REVIEW_PERIOD = timedelta(days=20)
INFORMATION_PERIOD = timedelta(days=14)
MAX_DOCUMENTS_PER_CASE = 10

OPEN_STATUSES = frozenset({CaseStatus.IN_REVIEW, CaseStatus.AWAITING_INFORMATION})


@dataclass(frozen=True)
class DecisionEffect:
    case_status: CaseStatus
    invoice_status: InvoiceStatus
    due_at: datetime | None


def decide(status: CaseStatus, outcome: Outcome, now: datetime) -> DecisionEffect:
    ensure_open(status)
    match outcome:
        case Outcome.ACCEPT:
            return DecisionEffect(CaseStatus.ACCEPTED, InvoiceStatus.ADJUSTED, None)
        case Outcome.REJECT:
            return DecisionEffect(CaseStatus.REJECTED, InvoiceStatus.PAYABLE, None)
        case Outcome.REQUEST_INFORMATION:
            return DecisionEffect(
                CaseStatus.AWAITING_INFORMATION, InvoiceStatus.PAUSED, now + INFORMATION_PERIOD
            )


def ensure_open(status: CaseStatus) -> None:
    if status not in OPEN_STATUSES:
        raise ConflictError("This case is already closed.")


def validate_claim(
    *, claimed_cents: int, total_cents: int, returned_on: date, ordered_on: date, today: date
) -> None:
    if not 0 < claimed_cents <= total_cents:
        raise InvalidRequestError("The amount can't be more than the order total.")
    if returned_on < ordered_on:
        raise InvalidRequestError("The return date can't be before the order date.")
    if returned_on > today:
        raise InvalidRequestError("The return date can't be in the future.")
