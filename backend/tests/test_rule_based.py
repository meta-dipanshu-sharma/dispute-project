import uuid

import pytest

from app.analysis.contract import CaseFacts, EvidenceDocument, Page
from app.analysis.rule_based import RuleBasedAnalyzer
from app.analysis.suggestion import suggest
from app.domain.types import Outcome, Requirement

RECEIPT = "Order: ORD-10482\nParcel accepted for return"
DELIVERY = "Order: ORD-10482\nDelivered to Nordlicht Outdoor"
REFUND = "Order: ORD-10482\nRefund approved: €89.90"


def analyze(*texts: str):
    """Returns the findings, the suggestion and the draft reply."""
    documents = tuple(
        EvidenceDocument(uuid.uuid4(), f"{i}.txt", (Page(1, text),) if text else ())
        for i, text in enumerate(texts)
    )
    facts = CaseFacts("RS-1", "ORD-10482", "Mira", "Nordlicht Outdoor", "Shoes", 8990, documents)
    analyzer = RuleBasedAnalyzer()
    findings = [analyzer.assess(facts, requirement) for requirement in Requirement]
    suggestion = suggest(findings)
    return findings, suggestion, "".join(analyzer.write_reply(facts, findings, suggestion.outcome))


def statuses(*texts: str) -> list[str]:
    return [finding.status for finding in analyze(*texts)[0]]


def test_complete_evidence_suggests_accepting():
    findings, suggestion, draft = analyze(RECEIPT, DELIVERY, REFUND)

    assert [finding.status for finding in findings] == ["found", "found", "found"]
    assert suggestion.outcome is Outcome.ACCEPT
    assert "€89.90" in draft


def test_missing_refund_suggests_asking_and_cites_what_it_found():
    findings, suggestion, draft = analyze(RECEIPT, DELIVERY)

    assert [finding.status for finding in findings] == ["found", "found", "missing"]
    assert suggestion.outcome is Outcome.REQUEST_INFORMATION
    assert findings[0].citation.quote == "Parcel accepted for return"
    assert "- the merchant's refund confirmation" in draft


@pytest.mark.parametrize(
    "refund",
    [
        "Order: ORD-99999\nRefund approved: €89.90",
        "Order: ORD-10482\nRefund approved: €50,00",
        "Order: ORD-10482\nRefund approved",
    ],
)
def test_evidence_that_does_not_match_is_contradictory(refund):
    findings, suggestion, _ = analyze(RECEIPT, DELIVERY, refund)

    assert findings[-1].status == "contradictory"
    assert suggestion.outcome is Outcome.REQUEST_INFORMATION
    assert suggestion.policy_rules[-1].id == "RET-5"


def test_right_document_wins_over_a_wrong_one():
    assert statuses("Order: ORD-99999\nRefund approved: €89.90", REFUND)[-1] == "found"


@pytest.mark.parametrize(
    "line", ["Refund confirmed: not yet, €89.90", "Gutschrift ausstehend 89,90 EUR"]
)
def test_a_negated_line_is_not_evidence(line):
    assert statuses(line)[-1] == "missing"


def test_german_evidence_is_understood():
    assert statuses("Paket eingeliefert\nZugestellt\nGutschrift 89,90 €") == ["found"] * 3


def test_rejecting_is_never_suggested():
    for texts in [(), (RECEIPT,), ("ORD-1",)]:
        assert analyze(*texts)[1].outcome is not Outcome.REJECT
