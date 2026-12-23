"""What any analyzer, demo rules or AI model, receives and returns."""

import uuid
from collections.abc import Iterator, Sequence
from dataclasses import dataclass
from typing import Annotated, Literal, Protocol

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.domain.types import FindingStatus, Outcome, Requirement


@dataclass(frozen=True)
class Page:
    number: int
    text: str


@dataclass(frozen=True)
class EvidenceDocument:
    id: uuid.UUID
    filename: str
    # Empty when no text could be read, for example from a photo.
    pages: tuple[Page, ...]


@dataclass(frozen=True)
class CaseFacts:
    reference: str
    order_number: str
    customer_name: str
    merchant_name: str
    item_name: str
    claimed_cents: int
    documents: tuple[EvidenceDocument, ...]


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class Citation(CamelModel):
    document_id: uuid.UUID
    filename: str
    page: int
    quote: str


class Finding(CamelModel):
    requirement: Requirement
    status: FindingStatus
    explanation: str
    citation: Citation | None = None


class PolicyRule(CamelModel):
    id: str
    text: str


class Suggestion(CamelModel):
    outcome: Outcome
    rationale: str
    policy_rules: list[PolicyRule]


class AnalysisResult(CamelModel):
    findings: list[Finding]
    suggestion: Suggestion
    draft_reply: str
    unread_filenames: list[str]


class CheckingRequirement(CamelModel):
    type: Literal["checking"] = "checking"
    requirement: Requirement


class FindingReady(CamelModel):
    type: Literal["finding"] = "finding"
    finding: Finding


class SuggestionReady(CamelModel):
    type: Literal["suggestion"] = "suggestion"
    suggestion: Suggestion


class DraftText(CamelModel):
    """The next piece of the draft reply."""

    type: Literal["draft"] = "draft"
    text: str


class CheckFinished(CamelModel):
    """The result is saved. The app loads the case again to show it."""

    type: Literal["finished"] = "finished"


class CheckFailed(CamelModel):
    type: Literal["failed"] = "failed"
    message: str


CheckEvent = Annotated[
    CheckingRequirement | FindingReady | SuggestionReady | DraftText | CheckFinished | CheckFailed,
    Field(discriminator="type"),
]


class Analyzer(Protocol):
    """The two jobs that need judgement about text. Everything else is ordinary code."""

    @property
    def name(self) -> str: ...

    def assess(self, facts: CaseFacts, requirement: Requirement) -> Finding: ...

    def write_reply(
        self, facts: CaseFacts, findings: Sequence[Finding], outcome: Outcome
    ) -> Iterator[str]:
        """Yield the draft reply in pieces, so people can watch it being written."""
        ...
