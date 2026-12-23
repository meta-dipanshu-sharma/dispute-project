from app.cases import list_cases
from app.demo_data import CLOSED_CASES, OPEN_CASES, add_demo_data
from app.domain.rules import OPEN_STATUSES
from app.models import Base


def test_demo_cases_are_added_once(session_factory, client):
    with session_factory() as session:
        for table in reversed(Base.metadata.sorted_tables):
            session.execute(table.delete())
        add_demo_data(session)
        add_demo_data(session)
        cases = list_cases(session)

    assert len(cases) == OPEN_CASES + CLOSED_CASES
    assert sum(case.status in OPEN_STATUSES for case in cases) == OPEN_CASES
    assert all((case.due_at is not None) == (case.status in OPEN_STATUSES) for case in cases)
    assert len(client.get("/api/demo/orders").json()) == 3
