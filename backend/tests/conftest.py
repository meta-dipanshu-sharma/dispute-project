import json
from collections.abc import Iterator
from datetime import timedelta
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.analysis.check import EvidenceCheck
from app.analysis.rule_based import RuleBasedAnalyzer
from app.api.dependencies import get_evidence_check
from app.bootstrap import migrate
from app.database import build_engine, get_session
from app.demo_data import DEMO_ORDERS
from app.main import app
from app.models import Order, utc_now

SAMPLES = Path(__file__).resolve().parents[2] / "samples"


@pytest.fixture
def session_factory(tmp_path: Path) -> Iterator[sessionmaker[Session]]:
    """A database with the demo orders, but without the made-up cases."""
    url = f"sqlite:///{tmp_path / 'test.db'}"
    migrate(url)
    engine = build_engine(url)
    factory = sessionmaker(engine, expire_on_commit=False)
    with factory.begin() as session:
        session.add_all(
            Order(
                order_number=number,
                merchant_name=merchant,
                customer_name=customer,
                customer_email=email,
                item_name=item,
                total_cents=total,
                ordered_on=utc_now().date() - timedelta(days=days_ago),
            )
            for number, merchant, customer, email, item, total, days_ago in DEMO_ORDERS
        )
    yield factory
    engine.dispose()


@pytest.fixture
def client(session_factory: sessionmaker[Session]) -> Iterator[TestClient]:
    def session() -> Iterator[Session]:
        with session_factory() as open_session:
            yield open_session

    check = EvidenceCheck(session_factory, RuleBasedAnalyzer())
    app.dependency_overrides[get_session] = session
    app.dependency_overrides[get_evidence_check] = lambda: check
    # Not used as a context manager, so the real startup code doesn't run.
    yield TestClient(app)
    app.dependency_overrides.clear()


def sample(name: str) -> tuple[str, tuple[str, bytes]]:
    return ("files", (name, (SAMPLES / name).read_bytes()))


def report(client: TestClient, *samples: str, **changes: Any) -> Any:
    fields = {
        "orderNumber": "ORD-10482",
        "email": "mira@example.com",
        "description": "I sent the shoes back but the invoice still shows the full amount.",
        "claimedCents": "8990",
        "returnedOn": str(utc_now().date() - timedelta(days=9)),
    } | changes
    return client.post("/api/disputes", data=fields, files=[sample(s) for s in samples] or None)


def open_case(client: TestClient, *samples: str) -> tuple[str, str]:
    """Report a dispute. Returns the customer's access token and the case id."""
    response = report(client, *samples)
    assert response.status_code == 201, response.text
    return response.json()["accessToken"], client.get("/api/cases").json()[0]["id"]


def get_case(client: TestClient, case_id: str) -> Any:
    return client.get(f"/api/cases/{case_id}").json()


def check(client: TestClient, case_id: str) -> list[Any]:
    """Run the evidence check and return all its steps."""
    response = client.post(f"/api/cases/{case_id}/checks")
    assert response.status_code == 200, response.text
    return [json.loads(line) for line in response.text.splitlines()]
