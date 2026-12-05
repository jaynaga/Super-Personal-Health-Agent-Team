from fastapi.testclient import TestClient

from app.fixtures import fixture
from app.main import create_app
from app.model import MockModel
from scripts.hosted import HostedCareApp


def test_hosted_container_blocks_ingestion_without_changing_local_app(tmp_path):
    event = fixture("grace", "hosted-ingress-check", "ehr", "Synthetic ingress check", "clinical_encounter",
                    "2026-04-13T10:00:00-04:00", "Fictional ingestion check.").model_dump(mode="json")
    care = create_app(tmp_path / "hosted.db", MockModel(), demo=True, auth="required", calendar="fixed")
    headers = {"X-Acting-User": "emily"}
    with TestClient(HostedCareApp(care)) as client:
        before = client.get("/v1/profiles/grace/sources?limit=100", headers=headers).json()
        for path in ("/v1/events", "/v1/events/", "/v1%2fevents"):
            for actor_headers in ({}, headers):
                assert client.post(path, json=event, headers=actor_headers).status_code == 404
        assert client.get("/v1/profiles/grace/sources?limit=100", headers=headers).json() == before
        assert client.get("/health").json()["worker_running"] is True
        assert client.get("/v1/profiles/grace/sources").status_code == 401
        assert client.get("/v1/profiles/grace/sources", headers={"X-Acting-User": "sarah"}).status_code == 403
        assert client.post("/v1/profiles/grace/chat", headers=headers, json={
            "message": "Grace prefers afternoon appointments.", "client_message_id": "hosted-chat-check"
        }).status_code == 200
    # The deployment boundary must not remove Jacob's local synthetic ingestion.
    local = create_app(tmp_path / "local.db", MockModel(), demo=True, auth="required", calendar="fixed")
    with TestClient(local) as client:
        assert client.post("/v1/events", json=event).status_code == 200
