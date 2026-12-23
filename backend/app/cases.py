"""Use cases for disputes. The HTTP layer calls these; they own the transaction."""

import secrets
import uuid
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload
from sqlalchemy.orm.exc import StaleDataError

from app.domain import rules
from app.domain.errors import ConflictError, InvalidRequestError, NotFoundError
from app.domain.policy import REASON_CODE
from app.domain.types import (
    Actor,
    CaseStatus,
    InvoiceStatus,
    Outcome,
    Party,
)
from app.models import AuditEvent, Decision, DisputeCase, Document, Order, utc_now
from app.uploads import ValidatedFile

# No 0/O or 1/I, so people can read a reference out loud.
REFERENCE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

OUTCOME_SUMMARIES = {
    Outcome.ACCEPT: "Accepted the claim. The invoice is reduced by the disputed amount.",
    Outcome.REQUEST_INFORMATION: "Asked for more information. The invoice stays paused.",
    Outcome.REJECT: "Rejected the claim. The invoice is payable again.",
}


@dataclass(frozen=True)
class NewDispute:
    order_number: str
    email: str
    description: str
    claimed_cents: int
    returned_on: date


@dataclass(frozen=True)
class NewDecision:
    outcome: Outcome
    reply: str
    case_version: int


def open_dispute(
    session: Session, dispute: NewDispute, files: Sequence[ValidatedFile]
) -> DisputeCase:
    order = session.scalar(select(Order).where(Order.order_number == dispute.order_number))
    # One message for both problems, so nobody can find out which order numbers exist.
    if order is None or order.customer_email.casefold() != dispute.email.casefold():
        raise InvalidRequestError("We couldn't find an order with this number and email address.")

    already_open = session.scalar(
        select(DisputeCase.reference).where(
            DisputeCase.order_id == order.id, DisputeCase.status.in_(rules.OPEN_STATUSES)
        )
    )
    if already_open:
        raise ConflictError(f"There is already an open case for this order: {already_open}.")

    now = utc_now()
    rules.validate_claim(
        claimed_cents=dispute.claimed_cents,
        total_cents=order.total_cents,
        returned_on=dispute.returned_on,
        ordered_on=order.ordered_on,
        today=now.astimezone(UTC).date(),
    )

    case = DisputeCase(
        id=uuid.uuid4(),
        reference=create_reference(),
        access_token=secrets.token_urlsafe(32),
        order=order,
        reason_code=REASON_CODE,
        status=CaseStatus.IN_REVIEW,
        invoice_status=InvoiceStatus.PAUSED,
        description=dispute.description,
        claimed_cents=dispute.claimed_cents,
        returned_on=dispute.returned_on,
        opened_at=now,
        updated_at=now,
        due_at=now + rules.REVIEW_PERIOD,
    )
    session.add(case)
    _record(case, now, Actor.CUSTOMER, "Reported a return that is still being billed.")
    _attach(case, files, Party.CUSTOMER, now)
    _commit(session)
    return case


def add_documents(
    session: Session, case: DisputeCase, files: Sequence[ValidatedFile], party: Party
) -> None:
    rules.ensure_open(case.status)
    if not files:
        raise InvalidRequestError("Choose at least one file.")
    now = utc_now()
    _attach(case, files, party, now)
    if case.status is CaseStatus.AWAITING_INFORMATION:
        case.status = CaseStatus.IN_REVIEW
    # Changing the case row also moves its version, so an open decision form becomes stale.
    case.updated_at = now
    _commit(session)


def record_decision(session: Session, case: DisputeCase, new: NewDecision) -> None:
    if case.version != new.case_version:
        raise ConflictError("This case changed since you opened it. Review it and decide again.")

    now = utc_now()
    effect = rules.decide(case.status, new.outcome, now)
    analysis = case.current_analysis

    case.decisions.append(
        Decision(
            analysis=analysis,
            outcome=new.outcome,
            reply=new.reply,
            decided_at=now,
        )
    )
    case.status = effect.case_status
    case.invoice_status = effect.invoice_status
    case.due_at = effect.due_at
    case.updated_at = now
    _record(case, now, Actor.CASE_WORKER, OUTCOME_SUMMARIES[new.outcome])
    if analysis:
        _record(case, now, Actor.CASE_WORKER, _describe_use_of_draft(analysis.result, new))
    _commit(session)


def list_cases(session: Session) -> Sequence[DisputeCase]:
    """All cases, with the most urgent first and closed cases last."""
    cases = session.scalars(select(DisputeCase).options(joinedload(DisputeCase.order))).all()
    never = datetime.max.replace(tzinfo=UTC)
    return sorted(cases, key=lambda case: (case.due_at or never, case.opened_at))


def get_case(session: Session, case_id: uuid.UUID) -> DisputeCase:
    case = session.get(DisputeCase, case_id)
    if case is None:
        raise NotFoundError("This case doesn't exist.")
    return case


def get_case_by_token(session: Session, access_token: str) -> DisputeCase:
    case = session.scalar(select(DisputeCase).where(DisputeCase.access_token == access_token))
    if case is None:
        raise NotFoundError("This case doesn't exist.")
    return case


def get_document(session: Session, case_id: uuid.UUID, document_id: uuid.UUID) -> Document:
    document = session.get(Document, document_id)
    if document is None or document.case_id != case_id:
        raise NotFoundError("This document doesn't exist.")
    return document


def create_reference() -> str:
    return "RS-" + "".join(secrets.choice(REFERENCE_ALPHABET) for _ in range(6))


def _describe_use_of_draft(result: dict[str, Any], new: NewDecision) -> str:
    followed = "Followed" if result["suggestion"]["outcome"] == new.outcome else "Overruled"
    draft = str(result["draftReply"]).strip()
    edited = "sent the draft unchanged" if draft == new.reply.strip() else "edited the draft"
    return f"{followed} the assistant's suggestion and {edited}."


def _attach(case: DisputeCase, files: Sequence[ValidatedFile], party: Party, now: datetime) -> None:
    if len(case.documents) + len(files) > rules.MAX_DOCUMENTS_PER_CASE:
        raise InvalidRequestError(
            f"A case can have up to {rules.MAX_DOCUMENTS_PER_CASE} documents."
        )
    for file in files:
        case.documents.append(
            Document(
                uploaded_by=party,
                filename=file.filename,
                content_type=file.content_type,
                size_bytes=len(file.content),
                content=file.content,
                uploaded_at=now,
            )
        )
        # The workspace uploads on the merchant's behalf, so the actor is the case worker.
        actor = Actor.CUSTOMER if party is Party.CUSTOMER else Actor.CASE_WORKER
        suffix = "" if party is Party.CUSTOMER else " for the merchant"
        _record(case, now, actor, f"Uploaded {file.filename}{suffix}.")


def _record(case: DisputeCase, now: datetime, actor: Actor, summary: str) -> None:
    case.events.append(AuditEvent(at=now, actor=actor, summary=summary))


def _commit(session: Session) -> None:
    try:
        session.commit()
    except (StaleDataError, IntegrityError) as error:
        session.rollback()
        raise ConflictError("Someone else changed this case. Reload it and try again.") from error
