"""The policy for the one supported reason: a return that was not processed.

The wording is made up for this demo. It is not a real company's policy.
"""

from dataclasses import dataclass

from app.domain.types import Requirement

REASON_CODE = "return_not_processed"


@dataclass(frozen=True)
class PolicyRule:
    id: str
    text: str


RULES = {
    rule.id: rule
    for rule in (
        PolicyRule("RET-1", "The customer shows that the item was handed over for return."),
        PolicyRule("RET-2", "The return is shown as delivered to the merchant."),
        PolicyRule("RET-3", "The merchant confirms a refund that matches the claimed amount."),
        PolicyRule("RET-4", "The invoice stays paused while evidence is missing."),
        PolicyRule("RET-5", "Contradictory evidence is always checked by a person."),
    )
}

RULE_FOR_REQUIREMENT = {
    Requirement.RETURN_RECEIPT: "RET-1",
    Requirement.RETURN_DELIVERY: "RET-2",
    Requirement.REFUND_CONFIRMATION: "RET-3",
}
