from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi.testclient import TestClient

from app.main import create_app
from app.model import MockModel


def test_grace_watch_sources_keep_measurements_provenance_and_household_boundaries(tmp_path):
    with TestClient(create_app(tmp_path / "watch.db", MockModel(), demo=True, calendar="fixed")) as client:
        headers = {"X-Acting-User": "emily"}
        url = "/v1/profiles/grace/sources"
        response = client.get(url, headers=headers, params={"source_type": "wearable", "limit": 100})
        assert response.status_code == 200
        readings = response.json()
        assert len(readings) == 23
        assert {source["payload"]["device_id"] for source in readings} == {"companion-grace"}
        assert {source["payload"]["observation_type"] for source in readings} == {
            "sleep_duration", "step_count", "resting_heart_rate", "fall_event", "safe_zone_exit"}
        numeric = [source for source in readings if source["payload"]["unit"] != "event"]
        assert len(numeric) == 21
        assert len({datetime.fromisoformat(source["occurred_at"]).astimezone(ZoneInfo("America/New_York")).date()
                    for source in numeric}) == 7
        for source in readings:
            detail = client.get(f"{url}/{source['id']}", headers=headers)
            assert detail.status_code == 200 and detail.json()["payload"] == source["payload"]
            assert source["source_type"] == "wearable" and "simulat" in source["source_name"].lower()
        for actor in ("leo", "sarah"):
            assert client.get(url, headers={"X-Acting-User": actor}).status_code == 403
            assert client.get(f"{url}/{readings[0]['id']}", headers={"X-Acting-User": actor}).status_code == 403
        assert client.get(url).status_code == 401
        assert client.get(f"/v1/profiles/leo/sources/{readings[0]['id']}", headers=headers).status_code == 404
        clinical = client.get(url, headers=headers, params={"source_type": "ehr", "limit": 100}).json()
        assert any(source["event_type"] == "care_plan" for source in clinical)
        missed = next(source for source in clinical if source["external_id"] == "rec_g_missed")
        assert "fictional" in missed["payload"]["text"] and "did not attend" in missed["payload"]["text"]
        # Reset uses the same adapter and calendar movement, not client-side generated points.
        assert client.post("/v1/demo/reset", headers=headers, json={"variant": "main"}).status_code == 200
        again = client.get(url, headers=headers, params={"source_type": "wearable", "limit": 100}).json()
        assert {source["external_id"] for source in again} == {source["external_id"] for source in readings}
