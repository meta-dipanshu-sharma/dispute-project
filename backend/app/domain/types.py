from enum import StrEnum


class CaseStatus(StrEnum):
    IN_REVIEW = "in_review"
    AWAITING_INFORMATION = "awaiting_information"
    ACCEPTED = "accepted"
    REJECTED = "rejected"


class InvoiceStatus(StrEnum):
    PAUSED = "paused"
    ADJUSTED = "adjusted"
    PAYABLE = "payable"


class Outcome(StrEnum):
    ACCEPT = "accept"
    REQUEST_INFORMATION = "request_information"
    REJECT = "reject"


class Party(StrEnum):
    CUSTOMER = "customer"
    MERCHANT = "merchant"


class Actor(StrEnum):
    CUSTOMER = "customer"
    CASE_WORKER = "case_worker"
    ASSISTANT = "assistant"


class Requirement(StrEnum):
    RETURN_RECEIPT = "return_receipt"
    RETURN_DELIVERY = "return_delivery"
    REFUND_CONFIRMATION = "refund_confirmation"


class FindingStatus(StrEnum):
    FOUND = "found"
    MISSING = "missing"
    CONTRADICTORY = "contradictory"
