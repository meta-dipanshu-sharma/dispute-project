"""A free, offline stand-in for an AI model.

It finds evidence with keywords, so a demo needs no API key and always gives the same
result. `LanguageModelAnalyzer` takes over once a key is set.
"""

import re
import time
from collections.abc import Iterator, Sequence

from app.analysis.contract import CaseFacts, Citation, EvidenceDocument, Finding, Page
from app.domain.types import FindingStatus, Outcome, Requirement

ORDER_NUMBER = re.compile(r"\bORD-\d{5}\b")
AMOUNT = re.compile(r"(?:€|EUR)\s?(\d+)[.,](\d{2})\b|\b(\d+)[.,](\d{2})\s?(?:€|EUR)")
NEGATION = re.compile(r"\b(?:no|not|pending|cannot|nicht|kein\w*|ausstehend)\b", re.IGNORECASE)

EVIDENCE_PATTERNS = {
    Requirement.RETURN_RECEIPT: re.compile(
        r"parcel accepted|proof of postage|handed over|eingeliefert", re.IGNORECASE
    ),
    Requirement.RETURN_DELIVERY: re.compile(
        r"delivered to|return received|zugestellt", re.IGNORECASE
    ),
    Requirement.REFUND_CONFIRMATION: re.compile(
        r"refund (?:issued|approved|confirmed)|credit note|gutschrift", re.IGNORECASE
    ),
}

LABELS = {
    Requirement.RETURN_RECEIPT: "proof that the item was sent back",
    Requirement.RETURN_DELIVERY: "proof that the return was delivered",
    Requirement.REFUND_CONFIRMATION: "the merchant's refund confirmation",
}


def format_euro(cents: int) -> str:
    return f"€{cents // 100}.{cents % 100:02d}"


class RuleBasedAnalyzer:
    name = "demo-rules"

    def __init__(self, step_seconds: float = 0) -> None:
        self._step_seconds = step_seconds

    def assess(self, facts: CaseFacts, requirement: Requirement) -> Finding:
        time.sleep(self._step_seconds)
        candidates = [
            self._judge(requirement, facts, document, page, line)
            for document, page, line in self._matching_lines(requirement, facts)
        ]
        found = next((c for c in candidates if c.status is FindingStatus.FOUND), None)
        if found:
            return found
        if candidates:
            return candidates[0]
        return Finding(
            requirement=requirement,
            status=FindingStatus.MISSING,
            explanation=f"No document contains {LABELS[requirement]}.",
        )

    def _matching_lines(
        self, requirement: Requirement, facts: CaseFacts
    ) -> Iterator[tuple[EvidenceDocument, Page, str]]:
        pattern = EVIDENCE_PATTERNS[requirement]
        for document in facts.documents:
            for page in document.pages:
                for line in page.text.splitlines():
                    if pattern.search(line) and not NEGATION.search(line):
                        yield document, page, line.strip()

    def _judge(
        self,
        requirement: Requirement,
        facts: CaseFacts,
        document: EvidenceDocument,
        page: Page,
        line: str,
    ) -> Finding:
        status = FindingStatus.FOUND
        explanation = f"This document contains {LABELS[requirement]}."

        order_numbers = set(ORDER_NUMBER.findall(page.text))
        amounts = {
            int(match[1] or match[3]) * 100 + int(match[2] or match[4])
            for match in AMOUNT.finditer(line)
        }
        if order_numbers and facts.order_number not in order_numbers:
            status = FindingStatus.CONTRADICTORY
            other = ", ".join(sorted(order_numbers))
            explanation = f"This document is for {other}, but the case is for {facts.order_number}."
        elif requirement is Requirement.REFUND_CONFIRMATION and facts.claimed_cents not in amounts:
            status = FindingStatus.CONTRADICTORY
            stated = ", ".join(format_euro(amount) for amount in sorted(amounts)) or "no amount"
            explanation = (
                f"The confirmation states {stated}, "
                f"but the customer claims {format_euro(facts.claimed_cents)}."
            )

        return Finding(
            requirement=requirement,
            status=status,
            explanation=explanation,
            citation=Citation(
                document_id=document.id,
                filename=document.filename,
                page=page.number,
                quote=line[:300],
            ),
        )

    def write_reply(
        self, facts: CaseFacts, findings: Sequence[Finding], outcome: Outcome
    ) -> Iterator[str]:
        for word in re.findall(r"\s*\S+", self._compose(facts, findings, outcome)):
            time.sleep(self._step_seconds / 20)
            yield word

    def _compose(self, facts: CaseFacts, findings: Sequence[Finding], outcome: Outcome) -> str:
        amount = format_euro(facts.claimed_cents)
        if outcome is Outcome.ACCEPT:
            body = (
                f"We have confirmed that {facts.merchant_name} received your return "
                f"({facts.item_name}) and approved a refund of {amount}. We will reduce your "
                f"invoice for order {facts.order_number} by this amount."
            )
        else:
            missing = "\n".join(
                f"- {LABELS[finding.requirement]}"
                for finding in findings
                if finding.status is not FindingStatus.FOUND
            )
            body = (
                f"Thank you for telling us about your return ({facts.item_name}). To finish "
                f"checking case {facts.reference}, we still need:\n\n{missing}\n\n"
                f"Your invoice for order {facts.order_number} stays paused in the meantime. "
                "You don't need to pay the disputed amount while we check."
            )
        return f"Hello {facts.customer_name},\n\n{body}\n\nKind regards,\nThe Resolve team"
