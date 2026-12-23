from datetime import UTC, date, datetime, timedelta

import pytest

from app.domain import rules
from app.domain.errors import ConflictError, InvalidRequestError
from app.domain.types import CaseStatus, InvoiceStatus, Outcome

NOW = datetime(2026, 12, 1, tzinfo=UTC)


@pytest.mark.parametrize(
    ("outcome", "status", "invoice", "due_at"),
    [
        (Outcome.ACCEPT, CaseStatus.ACCEPTED, InvoiceStatus.ADJUSTED, None),
        (Outcome.REJECT, CaseStatus.REJECTED, InvoiceStatus.PAYABLE, None),
        (
            Outcome.REQUEST_INFORMATION,
            CaseStatus.AWAITING_INFORMATION,
            InvoiceStatus.PAUSED,
            NOW + timedelta(days=14),
        ),
    ],
)
def test_decision_sets_case_invoice_and_deadline(outcome, status, invoice, due_at):
    effect = rules.decide(CaseStatus.IN_REVIEW, outcome, NOW)

    assert (effect.case_status, effect.invoice_status, effect.due_at) == (status, invoice, due_at)


@pytest.mark.parametrize("status", [CaseStatus.ACCEPTED, CaseStatus.REJECTED])
def test_closed_case_cannot_be_decided_again(status):
    with pytest.raises(ConflictError):
        rules.decide(status, Outcome.ACCEPT, NOW)


@pytest.mark.parametrize(
    "change",
    [
        {"claimed_cents": 0},
        {"claimed_cents": 1001},
        {"returned_on": date(2026, 10, 31)},
        {"returned_on": date(2026, 12, 2)},
    ],
)
def test_impossible_claims_are_refused(change):
    claim = {
        "claimed_cents": 1000,
        "total_cents": 1000,
        "returned_on": date(2026, 11, 20),
        "ordered_on": date(2026, 11, 1),
        "today": date(2026, 12, 1),
    }
    rules.validate_claim(**claim)

    with pytest.raises(InvalidRequestError):
        rules.validate_claim(**(claim | change))
