import pytest
import json
from pathlib import Path
from fastapi.testclient import TestClient


def get_client():
    from main import app
    return TestClient(app)


def test_get_track_path_known_circuit(tmp_path, monkeypatch):
    monkeypatch.setattr("config.TRACK_PATHS_DIR", tmp_path)
    import main
    monkeypatch.setattr(main, "TRACK_PATHS_DIR", tmp_path)
    fake = {"circuit_id": "bahrain", "name": "Bahrain", "points": [[0.1, 0.2]], "bounds": {"x_min": 0, "x_max": 1, "y_min": 0, "y_max": 1}}
    (tmp_path / "bahrain.json").write_text(json.dumps(fake))
    client = get_client()
    r = client.get("/api/tracks/bahrain")
    assert r.status_code == 200
    data = r.json()
    assert data["circuit_id"] == "bahrain"
    assert len(data["points"]) == 1


def test_get_track_path_unknown_circuit():
    client = get_client()
    r = client.get("/api/tracks/nonexistent_circuit_xyz")
    assert r.status_code == 404


def test_live_positions_returns_structure():
    client = get_client()
    r = client.get("/api/live/positions")
    assert r.status_code == 200
    data = r.json()
    assert "positions" in data
    assert "is_live" in data
    assert isinstance(data["positions"], list)


def test_weekend_returns_structure():
    client = get_client()
    r = client.get("/api/weekend")
    assert r.status_code == 200
    data = r.json()
    assert "race" in data
    assert "sessions" in data
    assert isinstance(data["sessions"], list)
    for s in data["sessions"]:
        assert "type" in s
        assert "name" in s
        assert "start_time" in s
        assert "status" in s


def test_race_results_endpoint():
    client = get_client()
    r = client.get("/api/stats/race-results")
    assert r.status_code == 200
    data = r.json()
    assert "results" in data
    assert isinstance(data["results"], list)


def test_circuit_records_endpoint():
    client = get_client()
    r = client.get("/api/stats/circuit-records")
    assert r.status_code == 200
    data = r.json()
    assert "records" in data
    assert "bahrain" in data["records"]
    rec = data["records"]["bahrain"]
    assert "name" in rec
    assert "driver" in rec
    assert "time" in rec
    assert "year" in rec
