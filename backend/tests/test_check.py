"""What people see while a check runs, and what happens when it goes wrong."""

import uuid

from sqlalchemy import select

from app.analysis.check import EvidenceCheck
from app.analysis.rule_based import RuleBasedAnalyzer
from app.models import Analysis
from tests.conftest import check, get_case, open_case, sample


class BrokenAnalyzer(RuleBasedAnalyzer):
    def write_reply(self, facts, findings, outcome):
        yield "Hello"
        raise RuntimeError("model unavailable")


def saved_checks(session_factory):
    with session_factory() as session:
        return session.scalars(select(Analysis)).all()


def test_every_step_is_reported_in_order(client):
    _, case_id = open_case(client, "1-return-receipt.pdf")

    steps = check(client, case_id)

    types = [step["type"] for step in steps]
    assert types[:7] == [*["checking", "finding"] * 3, "suggestion"]
    assert set(types[7:-1]) == {"draft"}
    assert types[-1] == "finished"
    draft = "".join(step["text"] for step in steps if step["type"] == "draft")
    assert get_case(client, case_id)["analysis"]["result"]["draftReply"] == draft


def test_a_cancelled_check_saves_nothing(client, session_factory):
    _, case_id = open_case(client)
    steps = EvidenceCheck(session_factory, RuleBasedAnalyzer()).run(uuid.UUID(case_id))

    next(steps)
    steps.close()

    assert saved_checks(session_factory) == []


def test_a_failed_check_leaves_the_case_open_for_a_person(client, session_factory):
    _, case_id = open_case(client)

    *_, last = EvidenceCheck(session_factory, BrokenAnalyzer()).run(uuid.UUID(case_id))

    assert last.type == "failed"
    assert "unavailable" not in last.message
    assert saved_checks(session_factory) == []
    assert get_case(client, case_id)["status"] == "in_review"


def test_a_check_that_misses_a_new_file_is_not_saved(client, session_factory):
    _, case_id = open_case(client)
    steps = EvidenceCheck(session_factory, RuleBasedAnalyzer()).run(uuid.UUID(case_id))
    next(steps)

    client.post(f"/api/cases/{case_id}/documents", files=[sample("1-return-receipt.pdf")])
    *_, last = steps

    assert last.type == "failed"
    assert saved_checks(session_factory) == []


def test_unreadable_files_are_listed(client):
    photo = ("files", ("photo.png", b"\x89PNG\r\n\x1a\nnot a real picture"))
    _, case_id = open_case(client)
    client.post(f"/api/cases/{case_id}/documents", files=[photo])

    check(client, case_id)

    assert get_case(client, case_id)["analysis"]["result"]["unreadFilenames"] == ["photo.png"]
