"""Turns findings into a suggestion with fixed rules. An AI model never makes this choice."""

from collections.abc import Sequence

from app.analysis.contract import Finding, PolicyRule, Suggestion
from app.domain.policy import RULE_FOR_REQUIREMENT, RULES
from app.domain.types import FindingStatus, Outcome


def suggest(findings: Sequence[Finding]) -> Suggestion:
    # Rejecting a customer is never suggested. Only a person can choose that.
    statuses = {finding.status for finding in findings}
    if FindingStatus.CONTRADICTORY in statuses:
        outcome = Outcome.REQUEST_INFORMATION
        rationale = "Some evidence contradicts the case. Check it before you decide."
        extra_rules = ["RET-5"]
    elif FindingStatus.MISSING in statuses:
        outcome = Outcome.REQUEST_INFORMATION
        rationale = "Some required evidence is missing, so the invoice should stay paused."
        extra_rules = ["RET-4"]
    else:
        outcome = Outcome.ACCEPT
        rationale = "All required evidence was found and the amounts match."
        extra_rules = []
    rule_ids = [*RULE_FOR_REQUIREMENT.values(), *extra_rules]
    return Suggestion(
        outcome=outcome,
        rationale=rationale,
        policy_rules=[PolicyRule(id=rule_id, text=RULES[rule_id].text) for rule_id in rule_ids],
    )
