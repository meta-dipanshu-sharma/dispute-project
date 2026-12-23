"""The AI model is replaced by a small local server that speaks the same protocol."""

import json
import threading
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import pytest
from openai import OpenAI
from pydantic import ValidationError

from app.analysis.contract import CaseFacts, EvidenceDocument, Page
from app.analysis.language_model import LanguageModelAnalyzer
from app.config import Settings
from app.domain.types import Outcome, Requirement

RECEIPT = EvidenceDocument(
    uuid.uuid4(), "receipt.pdf", (Page(1, "Order: ORD-10482\nParcel  accepted for return"),)
)


@pytest.fixture
def model():
    """Set `model.answers`, then read `model.requests`."""

    class Handler(BaseHTTPRequestHandler):
        def do_POST(self):
            request = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            server.requests.append(request)
            answer = server.answers.pop(0)
            self.send_response(200)
            if request.get("stream"):
                self.send_header("Content-Type", "text/event-stream")
                self.end_headers()
                for word in answer:
                    self._write_event({"choices": [{"index": 0, "delta": {"content": word}}]})
                self.wfile.write(b"data: [DONE]\n\n")
            else:
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                message = {"role": "assistant", "content": answer}
                body = {"choices": [{"index": 0, "finish_reason": "stop", "message": message}]}
                self.wfile.write(json.dumps(body).encode())

        def _write_event(self, event):
            self.wfile.write(f"data: {json.dumps(event)}\n\n".encode())

        def log_message(self, *_):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    server.answers, server.requests = [], []
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield server
    server.shutdown()
    server.server_close()


@pytest.fixture
def analyzer(model):
    url = f"http://127.0.0.1:{model.server_port}/v1"
    return LanguageModelAnalyzer(OpenAI(api_key="test", base_url=url), "openai/gpt-oss-20b")


def facts(*documents: EvidenceDocument) -> CaseFacts:
    return CaseFacts(
        "RS-1", "ORD-10482", "Mira", "Nordlicht Outdoor", "Shoes", 8990, documents or (RECEIPT,)
    )


def verdict(**changes) -> str:
    answer = {
        "status": "found",
        "explanation": "The parcel was accepted.",
        "document": 1,
        "page": 1,
        "quote": "Parcel accepted for return",
    }
    return json.dumps(answer | changes)


def test_a_finding_links_to_the_quoted_document(model, analyzer):
    model.answers = [f"Here is my answer:\n```json\n{verdict()}\n```"]

    finding = analyzer.assess(facts(), Requirement.RETURN_RECEIPT)

    assert finding.status == "found"
    assert (finding.citation.document_id, finding.citation.page) == (RECEIPT.id, 1)
    assert model.requests[0]["model"] == "openai/gpt-oss-20b"
    assert "Parcel  accepted for return" in model.requests[0]["messages"][1]["content"]


def test_a_made_up_quote_is_never_shown_as_evidence(model, analyzer):
    model.answers = [verdict(quote="Refund approved: 89.90")]

    finding = analyzer.assess(facts(), Requirement.REFUND_CONFIRMATION)

    assert finding.status == "missing"
    assert finding.citation is None
    assert "check them yourself" in finding.explanation


def test_an_unusable_answer_gets_one_more_try(model, analyzer):
    model.answers = ["I think it is fine.", verdict()]
    assert analyzer.assess(facts(), Requirement.RETURN_RECEIPT).status == "found"

    model.answers = ["No idea.", '{"status": "maybe"}']
    with pytest.raises(RuntimeError):
        analyzer.assess(facts(), Requirement.RETURN_RECEIPT)


def test_the_model_is_not_asked_when_there_is_nothing_to_read(model, analyzer):
    photo = EvidenceDocument(uuid.uuid4(), "photo.png", ())

    assert analyzer.assess(facts(photo), Requirement.RETURN_RECEIPT).status == "missing"
    assert model.requests == []


def test_the_reply_arrives_in_pieces(model, analyzer):
    model.answers = [["Hello ", "Mira", ", ..."]]

    pieces = list(analyzer.write_reply(facts(), [], Outcome.ACCEPT))

    assert pieces == ["Hello ", "Mira", ", ..."]


def test_a_key_needs_the_address_of_its_host():
    with pytest.raises(ValidationError, match="RESOLVE_AI_BASE_URL"):
        Settings(_env_file=None, ai_api_key="secret")
    assert not Settings(_env_file=None, ai_api_key="").uses_ai
