from datetime import date
from typing import Annotated

from fastapi import APIRouter, File, Form, UploadFile, status
from sqlalchemy import select

from app import cases
from app.api import presenters, schemas
from app.api.dependencies import SessionDep
from app.demo_data import DEMO_ORDER_NUMBERS
from app.domain.types import Party
from app.models import Order
from app.uploads import read_uploads

router = APIRouter(prefix="/api", tags=["customer"])


@router.get("/demo/orders")
def list_demo_orders(session: SessionDep) -> list[schemas.DemoOrderOut]:
    """The made-up orders. A real product would never expose this list."""
    orders = session.scalars(
        select(Order).where(Order.order_number.in_(DEMO_ORDER_NUMBERS)).order_by(Order.order_number)
    )
    return [presenters.demo_order(order) for order in orders]


@router.post("/disputes", status_code=status.HTTP_201_CREATED)
def open_dispute(
    session: SessionDep,
    order_number: Annotated[str, Form(alias="orderNumber", max_length=32)],
    email: Annotated[str, Form(max_length=254)],
    description: Annotated[str, Form(min_length=10, max_length=2000)],
    claimed_cents: Annotated[int, Form(alias="claimedCents", gt=0)],
    returned_on: Annotated[date, Form(alias="returnedOn")],
    files: Annotated[list[UploadFile] | None, File()] = None,
) -> schemas.CustomerDisputeOut:
    dispute = cases.NewDispute(
        order_number=order_number.strip().upper(),
        email=email.strip(),
        description=description.strip(),
        claimed_cents=claimed_cents,
        returned_on=returned_on,
    )
    case = cases.open_dispute(session, dispute, read_uploads(files or []))
    return presenters.customer_dispute(case)


@router.get("/disputes/{access_token}")
def get_dispute(session: SessionDep, access_token: str) -> schemas.CustomerDisputeOut:
    return presenters.customer_dispute(cases.get_case_by_token(session, access_token))


@router.post("/disputes/{access_token}/documents")
def add_documents(
    session: SessionDep,
    access_token: str,
    files: Annotated[list[UploadFile], File()],
) -> schemas.CustomerDisputeOut:
    case = cases.get_case_by_token(session, access_token)
    cases.add_documents(session, case, read_uploads(files), Party.CUSTOMER)
    return presenters.customer_dispute(case)
