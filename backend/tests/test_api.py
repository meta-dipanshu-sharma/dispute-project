from tests.conftest import check, get_case, open_case, report, sample


def decide(client, case, outcome, reply="Thank you, we have checked your case."):
    return client.post(
        f"/api/cases/{case['id']}/decisions",
        json={"outcome": outcome, "reply": reply, "caseVersion": case["version"]},
    )


def test_a_dispute_from_report_to_decision(client):
    token, case_id = open_case(client, "1-return-receipt.pdf", "2-delivery-confirmation.pdf")
    assert get_case(client, case_id)["analysis"] is None
    assert client.get(f"/api/disputes/{token}").json()["invoiceStatus"] == "paused"

    check(client, case_id)
    result = get_case(client, case_id)["analysis"]["result"]
    assert [f["status"] for f in result["findings"]] == ["found", "found", "missing"]

    client.post(f"/api/cases/{case_id}/documents", files=[sample("3-refund-confirmation.pdf")])
    assert get_case(client, case_id)["analysis"] is None, "the old check misses the new file"

    check(client, case_id)
    case = get_case(client, case_id)
    result = case["analysis"]["result"]
    assert [f["status"] for f in result["findings"]] == ["found"] * 3
    assert result["suggestion"]["outcome"] == "accept"

    assert decide(client, case, "accept", result["draftReply"]).status_code == 200
    case = get_case(client, case_id)
    assert (case["status"], case["invoiceStatus"]) == ("accepted", "adjusted")
    assert case["events"][-1]["summary"] == (
        "Followed the assistant's suggestion and sent the draft unchanged."
    )
    customer = client.get(f"/api/disputes/{token}").json()
    assert customer["messages"][0]["text"] == result["draftReply"].strip()


def test_customer_view_hides_internal_information(client):
    token, _ = open_case(client)
    assert {"analysis", "events", "id"}.isdisjoint(client.get(f"/api/disputes/{token}").json())


def test_workspace_never_reveals_the_customer_link(client):
    token, case_id = open_case(client)
    assert token not in client.get(f"/api/cases/{case_id}").text


def test_answering_a_question_reopens_the_review(client):
    token, case_id = open_case(client)
    decide(client, get_case(client, case_id), "request_information")
    assert get_case(client, case_id)["status"] == "awaiting_information"

    client.post(f"/api/disputes/{token}/documents", files=[sample("1-return-receipt.pdf")])

    assert get_case(client, case_id)["status"] == "in_review"


def test_a_decision_on_an_outdated_case_is_refused(client):
    token, case_id = open_case(client)
    outdated = get_case(client, case_id)
    client.post(f"/api/disputes/{token}/documents", files=[sample("1-return-receipt.pdf")])

    response = decide(client, outdated, "accept")

    assert response.status_code == 409
    assert response.json()["code"] == "conflict"
    assert get_case(client, case_id)["status"] == "in_review"


def test_a_closed_case_takes_no_documents(client):
    token, case_id = open_case(client)
    decide(client, get_case(client, case_id), "reject")

    url = f"/api/disputes/{token}/documents"
    assert client.post(url, files=[sample("1-return-receipt.pdf")]).status_code == 409


def test_an_order_has_one_open_case(client):
    open_case(client)
    assert report(client).status_code == 409


def test_wrong_order_and_wrong_email_look_the_same(client):
    wrong_order = report(client, orderNumber="ORD-00000")
    wrong_email = report(client, email="someone@example.com")

    assert wrong_order.status_code == wrong_email.status_code == 422
    assert wrong_order.json() == wrong_email.json()


def test_file_content_decides_the_type(client):
    fake = ("files", ("receipt.pdf", b"<script>alert(1)</script>", "application/pdf"))
    token, case_id = open_case(client)

    response = client.post(f"/api/disputes/{token}/documents", files=[fake])

    assert response.status_code == 422
    assert get_case(client, case_id)["documents"] == []


def test_a_document_is_only_served_for_its_own_case(client):
    _, case_id = open_case(client, "1-return-receipt.pdf")
    document_id = get_case(client, case_id)["documents"][0]["id"]
    other = report(client, orderNumber="ORD-10517", email="jonas@example.com")
    assert other.status_code == 201
    other_id = next(c["id"] for c in client.get("/api/cases").json() if c["id"] != case_id)

    served = client.get(f"/api/cases/{case_id}/documents/{document_id}/content")
    assert served.content.startswith(b"%PDF")
    assert served.headers["x-content-type-options"] == "nosniff"
    assert client.get(f"/api/cases/{other_id}/documents/{document_id}/content").status_code == 404


def test_a_closed_case_is_not_checked(client):
    _, case_id = open_case(client)
    decide(client, get_case(client, case_id), "reject")

    assert client.post(f"/api/cases/{case_id}/checks").status_code == 409
