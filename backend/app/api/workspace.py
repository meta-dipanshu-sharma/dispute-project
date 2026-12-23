"""Endpoints for case workers. The demo has no login, so keep it on your own computer."""

import uuid
from collections.abc import Iterator
from typing import Annotated
from urllib.parse import quote

from fastapi import APIRouter, File, Response, UploadFile
from fastapi.responses import StreamingResponse

from app import cases
from app.api import presenters, schemas
from app.api.dependencies import EvidenceCheckDep, SessionDep
from app.domain import rules
from app.domain.types import Party
from app.uploads import read_uploads

router = APIRouter(prefix="/api/cases", tags=["workspace"])


@router.get("")
def list_cases(session: SessionDep) -> list[schemas.CaseSummaryOut]:
    return [presenters.case_summary(case) for case in cases.list_cases(session)]


@router.get("/{case_id}")
def get_case(session: SessionDep, case_id: uuid.UUID) -> schemas.CaseDetailOut:
    return presenters.case_detail(cases.get_case(session, case_id))


@router.post("/{case_id}/documents")
def add_documents(
    session: SessionDep,
    case_id: uuid.UUID,
    files: Annotated[list[UploadFile], File()],
) -> schemas.CaseDetailOut:
    case = cases.get_case(session, case_id)
    cases.add_documents(session, case, read_uploads(files), Party.MERCHANT)
    return presenters.case_detail(case)


@router.get("/{case_id}/documents/{document_id}/content")
def get_document_content(
    session: SessionDep, case_id: uuid.UUID, document_id: uuid.UUID
) -> Response:
    document = cases.get_document(session, case_id, document_id)
    return Response(
        document.content,
        media_type=document.content_type,
        headers={
            "Content-Disposition": f"inline; filename*=UTF-8''{quote(document.filename)}",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, no-store",
        },
    )


@router.post("/{case_id}/checks", response_class=StreamingResponse)
def check_evidence(
    session: SessionDep, evidence_check: EvidenceCheckDep, case_id: uuid.UUID
) -> StreamingResponse:
    """Check the evidence and send each step as one line of JSON (see `CheckEvent`)."""
    rules.ensure_open(cases.get_case(session, case_id).status)

    def lines() -> Iterator[str]:
        for event in evidence_check.run(case_id):
            yield event.model_dump_json(by_alias=True) + "\n"

    return StreamingResponse(
        lines(),
        media_type="application/x-ndjson",
        # Tells nginx to pass every line on right away.
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )


@router.post("/{case_id}/decisions")
def record_decision(
    session: SessionDep, case_id: uuid.UUID, decision: schemas.DecisionIn
) -> schemas.CaseDetailOut:
    case = cases.get_case(session, case_id)
    cases.record_decision(
        session, case, cases.NewDecision(decision.outcome, decision.reply, decision.case_version)
    )
    return presenters.case_detail(case)
