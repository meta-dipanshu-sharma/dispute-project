"""Runs one evidence check and reports every step, so people can watch it."""

import logging
import uuid
from collections.abc import Iterator
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker, undefer

from app import cases
from app.analysis.contract import (
    AnalysisResult,
    Analyzer,
    CaseFacts,
    CheckEvent,
    CheckFailed,
    CheckFinished,
    CheckingRequirement,
    DraftText,
    EvidenceDocument,
    Finding,
    FindingReady,
    SuggestionReady,
)
from app.analysis.suggestion import suggest
from app.analysis.text_extraction import extract_pages
from app.domain import rules
from app.domain.types import Actor, FindingStatus, Requirement
from app.models import Analysis, AuditEvent, DisputeCase, Document, utc_now

logger = logging.getLogger(__name__)


class EvidenceCheck:
    def __init__(self, session_factory: sessionmaker[Session], analyzer: Analyzer) -> None:
        self._session_factory = session_factory
        self._analyzer = analyzer

    def run(self, case_id: uuid.UUID) -> Iterator[CheckEvent]:
        """Closing the iterator cancels the check. Only a complete result is saved."""
        started_at = utc_now()
        try:
            # No transaction stays open while the analyzer works, because a model can be slow.
            facts = self._load_facts(case_id)
            findings: list[Finding] = []
            for requirement in Requirement:
                yield CheckingRequirement(requirement=requirement)
                finding = self._analyzer.assess(facts, requirement)
                findings.append(finding)
                yield FindingReady(finding=finding)

            suggestion = suggest(findings)
            yield SuggestionReady(suggestion=suggestion)

            draft = ""
            for text in self._analyzer.write_reply(facts, findings, suggestion.outcome):
                draft += text
                yield DraftText(text=text)

            result = AnalysisResult(
                findings=findings,
                suggestion=suggestion,
                draft_reply=draft.strip(),
                unread_filenames=[doc.filename for doc in facts.documents if not doc.pages],
            )
            if self._save(case_id, started_at, result):
                yield CheckFinished()
            else:
                yield CheckFailed(message="The case changed during the check. Check it again.")
        except Exception:
            logger.exception("The check of case %s failed", case_id)
            yield CheckFailed(
                message="The evidence check failed. You can try again, or decide without it."
            )

    def _load_facts(self, case_id: uuid.UUID) -> CaseFacts:
        with self._session_factory() as session:
            case = cases.get_case(session, case_id)
            documents = session.scalars(
                select(Document)
                .where(Document.case_id == case_id)
                .order_by(Document.uploaded_at)
                .options(undefer(Document.content))
            ).all()
            return CaseFacts(
                reference=case.reference,
                order_number=case.order.order_number,
                customer_name=case.order.customer_name,
                merchant_name=case.order.merchant_name,
                item_name=case.order.item_name,
                claimed_cents=case.claimed_cents,
                documents=tuple(
                    EvidenceDocument(
                        document.id,
                        document.filename,
                        extract_pages(document.content, document.content_type),
                    )
                    for document in documents
                ),
            )

    def _save(self, case_id: uuid.UUID, started_at: datetime, result: AnalysisResult) -> bool:
        with self._session_factory.begin() as session:
            case = session.get_one(DisputeCase, case_id)
            newer_files = any(document.uploaded_at > started_at for document in case.documents)
            if newer_files or case.status not in rules.OPEN_STATUSES:
                return False
            now = utc_now()
            found = sum(finding.status is FindingStatus.FOUND for finding in result.findings)
            session.add_all(
                [
                    Analysis(
                        case_id=case_id,
                        engine=self._analyzer.name,
                        started_at=started_at,
                        finished_at=now,
                        result=result.model_dump(mode="json", by_alias=True),
                    ),
                    AuditEvent(
                        case_id=case_id,
                        at=now,
                        actor=Actor.ASSISTANT,
                        summary=f"Checked the evidence: {found} of {len(result.findings)} "
                        "requirements found.",
                    ),
                ]
            )
            return True
