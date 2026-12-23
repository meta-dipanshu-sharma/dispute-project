"""Made-up orders and cases. None of the people, shops or numbers are real."""

import secrets
import uuid
from datetime import datetime, timedelta
from random import Random

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.cases import OUTCOME_SUMMARIES, create_reference
from app.domain import rules
from app.domain.policy import REASON_CODE
from app.domain.types import Actor, CaseStatus, InvoiceStatus, Outcome, Party
from app.models import AuditEvent, Decision, DisputeCase, Document, Order, utc_now

# number, merchant, customer, email, item, total in cents, ordered days ago
DEMO_ORDERS = (
    ("ORD-10482", "Nordlicht Outdoor", "Mira Vogel", "mira@example.com",
     "Trail running shoes", 8990, 38),
    ("ORD-10517", "Kiezkaffee", "Jonas Weber", "jonas@example.com",
     "Espresso grinder", 14900, 30),
    ("ORD-10533", "Lumen Living", "Aylin Demir", "aylin@example.com",
     "Desk lamp", 5495, 24),
)  # fmt: skip
DEMO_ORDER_NUMBERS = [number for number, *_ in DEMO_ORDERS]

OPEN_CASES = 45
CLOSED_CASES = 275

FIRST_NAMES = (
    "Lena", "Emre", "Sofia", "Paul", "Noor", "Clara", "Mateusz", "Ida", "Kofi", "Hanna",
    "Luca", "Yuki", "Marta", "Finn", "Leila", "Oskar",
)  # fmt: skip
LAST_NAMES = (
    "Albrecht", "Yilmaz", "Rossi", "Keller", "Haddad", "Lindner", "Nowak", "Berg", "Mensah",
    "Schuster", "Tanaka", "Silva", "Brandt", "Karimi", "Winter",
)  # fmt: skip
PRODUCTS = (
    ("Nordlicht Outdoor", "Rain jacket", 12990),
    ("Nordlicht Outdoor", "Hiking backpack", 9900),
    ("Kiezkaffee", "Pour-over kettle", 4950),
    ("Lumen Living", "Floor lamp", 18900),
    ("Lumen Living", "Wool blanket", 7990),
    ("Papierfuchs", "Fountain pen", 3890),
    ("Radwerk Mitte", "Bike helmet", 6995),
    ("Radwerk Mitte", "Pannier bag", 8450),
)
CLOSED_REPLIES = {
    Outcome.ACCEPT: "We accepted your claim and reduced your invoice by the disputed amount.",
    Outcome.REJECT: "The merchant has not received a return, so the invoice is payable again.",
}


def add_demo_data(session: Session) -> None:
    if session.scalar(select(Order.id).limit(1)):
        return
    now = utc_now()
    session.add_all(
        Order(
            order_number=number,
            merchant_name=merchant,
            customer_name=customer,
            customer_email=email,
            item_name=item,
            total_cents=total,
            ordered_on=now.date() - timedelta(days=days_ago),
        )
        for number, merchant, customer, email, item, total, days_ago in DEMO_ORDERS
    )
    # A fixed seed gives everyone the same people, shops and amounts.
    random = Random(20)
    session.add_all(_make_case(random, index, now) for index in range(OPEN_CASES + CLOSED_CASES))
    session.commit()


def _make_case(random: Random, index: int, now: datetime) -> DisputeCase:
    is_open = index < OPEN_CASES
    age = random.uniform(0.2, 18) if is_open else random.uniform(21, 400)
    opened_at = now - timedelta(days=age)
    first, last = random.choice(FIRST_NAMES), random.choice(LAST_NAMES)
    merchant, item, total = random.choice(PRODUCTS)
    order = Order(
        order_number=f"ORD-{20000 + index}",
        merchant_name=merchant,
        customer_name=f"{first} {last}",
        customer_email=f"{first}.{last}.{index}@example.com".lower(),
        item_name=item,
        total_cents=total,
        ordered_on=opened_at.date() - timedelta(days=random.randint(12, 30)),
    )
    case = DisputeCase(
        id=uuid.uuid4(),
        reference=create_reference(),
        access_token=secrets.token_urlsafe(32),
        order=order,
        reason_code=REASON_CODE,
        status=CaseStatus.IN_REVIEW,
        invoice_status=InvoiceStatus.PAUSED,
        description=f"I sent the {item.lower()} back, but I am still being billed for it.",
        claimed_cents=total,
        returned_on=opened_at.date() - timedelta(days=random.randint(2, 10)),
        opened_at=opened_at,
        updated_at=opened_at,
        due_at=opened_at + rules.REVIEW_PERIOD,
        events=[_event(opened_at, Actor.CUSTOMER, "Reported a return that is still being billed.")],
    )
    if random.random() < 0.7:
        _add_receipt(case, opened_at)
    if not is_open:
        outcome = random.choices((Outcome.ACCEPT, Outcome.REJECT), weights=(4, 1))[0]
        _close(case, outcome, opened_at + timedelta(days=random.uniform(1, 15)))
    return case


def _add_receipt(case: DisputeCase, at: datetime) -> None:
    text = f"Parcel receipt\nOrder: {case.order.order_number}\nParcel accepted for return\n"
    content = text.encode()
    case.documents.append(
        Document(
            uploaded_by=Party.CUSTOMER,
            filename="parcel-receipt.txt",
            content_type="text/plain",
            size_bytes=len(content),
            content=content,
            uploaded_at=at,
        )
    )
    case.events.append(_event(at, Actor.CUSTOMER, "Uploaded parcel-receipt.txt."))


def _close(case: DisputeCase, outcome: Outcome, at: datetime) -> None:
    effect = rules.decide(case.status, outcome, at)
    case.status = effect.case_status
    case.invoice_status = effect.invoice_status
    case.due_at = effect.due_at
    case.updated_at = at
    case.decisions.append(Decision(outcome=outcome, reply=CLOSED_REPLIES[outcome], decided_at=at))
    case.events.append(_event(at, Actor.CASE_WORKER, OUTCOME_SUMMARIES[outcome]))


def _event(at: datetime, actor: Actor, summary: str) -> AuditEvent:
    return AuditEvent(at=at, actor=actor, summary=summary)
