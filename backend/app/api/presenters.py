"""Turns database rows into API responses."""

from app.analysis.contract import AnalysisResult
from app.api import schemas
from app.models import Analysis, DisputeCase, Document, Order


def demo_order(order: Order) -> schemas.DemoOrderOut:
    return schemas.DemoOrderOut(
        order_number=order.order_number,
        email=order.customer_email,
        item_name=order.item_name,
        merchant_name=order.merchant_name,
        total_cents=order.total_cents,
    )


def document(row: Document) -> schemas.DocumentOut:
    return schemas.DocumentOut(
        id=row.id,
        filename=row.filename,
        content_type=row.content_type,
        size_bytes=row.size_bytes,
        uploaded_by=row.uploaded_by,
        uploaded_at=row.uploaded_at,
    )


def customer_dispute(case: DisputeCase) -> schemas.CustomerDisputeOut:
    return schemas.CustomerDisputeOut(
        reference=case.reference,
        access_token=case.access_token,
        status=case.status,
        invoice_status=case.invoice_status,
        order_number=case.order.order_number,
        item_name=case.order.item_name,
        merchant_name=case.order.merchant_name,
        claimed_cents=case.claimed_cents,
        opened_at=case.opened_at,
        due_at=case.due_at,
        documents=[document(row) for row in case.documents],
        messages=[
            schemas.CustomerMessageOut(text=decision.reply, sent_at=decision.decided_at)
            for decision in case.decisions
        ],
    )


def case_summary(case: DisputeCase) -> schemas.CaseSummaryOut:
    return schemas.CaseSummaryOut(
        id=case.id,
        reference=case.reference,
        status=case.status,
        customer_name=case.order.customer_name,
        merchant_name=case.order.merchant_name,
        item_name=case.order.item_name,
        claimed_cents=case.claimed_cents,
        opened_at=case.opened_at,
        due_at=case.due_at,
    )


def case_detail(case: DisputeCase) -> schemas.CaseDetailOut:
    analysis = case.current_analysis
    return schemas.CaseDetailOut(
        **case_summary(case).model_dump(),
        version=case.version,
        invoice_status=case.invoice_status,
        order_number=case.order.order_number,
        order_total_cents=case.order.total_cents,
        ordered_on=case.order.ordered_on,
        returned_on=case.returned_on,
        description=case.description,
        documents=[document(row) for row in case.documents],
        analysis=_analysis(analysis) if analysis else None,
        decisions=[
            schemas.DecisionOut(
                id=row.id,
                outcome=row.outcome,
                reply=row.reply,
                draft_reply=row.analysis.result["draftReply"] if row.analysis else None,
                decided_at=row.decided_at,
            )
            for row in case.decisions
        ],
        events=[
            schemas.AuditEventOut(id=row.id, at=row.at, actor=row.actor, summary=row.summary)
            for row in case.events
        ],
    )


def _analysis(row: Analysis) -> schemas.AnalysisOut:
    return schemas.AnalysisOut(
        engine=row.engine,
        finished_at=row.finished_at,
        result=AnalysisResult.model_validate(row.result),
    )
