"""Manages season state: current race, completed races, predictions cache."""
import json
from datetime import date, datetime
from pathlib import Path
from config import STATE_FILE, COMPLETED_RACES, CURRENT_SEASON
from calendar_2026 import CALENDAR_2026, GRID_2026, DRIVER_PACE_2026

DEFAULT_STATE = {
    "season": CURRENT_SEASON,
    "current_round": 1,
    "phase": "pre_season",  # pre_season | qualifying | race | post_race
    "last_updated": None,
    "predictions": [],
    "qualifying_results": [],
    "live_session": None,
}


def _load_json(path: Path, default):
    try:
        if path.exists():
            return json.loads(path.read_text())
    except Exception:
        pass
    return default


def get_state() -> dict:
    return _load_json(STATE_FILE, dict(DEFAULT_STATE))


def save_state(state: dict):
    STATE_FILE.write_text(json.dumps(state, indent=2, default=str))


def get_completed_races() -> list:
    return _load_json(COMPLETED_RACES, [])


def add_completed_race(race_data: dict):
    races = get_completed_races()
    races.append(race_data)
    COMPLETED_RACES.write_text(json.dumps(races, indent=2, default=str))


def get_current_race() -> dict | None:
    today = date.today()
    upcoming = [r for r in CALENDAR_2026 if date.fromisoformat(r["date"]) >= today]
    if upcoming:
        return min(upcoming, key=lambda r: r["date"])
    return CALENDAR_2026[-1] if CALENDAR_2026 else None


def advance_to_next_race():
    state = get_state()
    current = state.get("current_round", 1)
    next_round = current + 1
    if next_round <= len(CALENDAR_2026):
        state["current_round"] = next_round
        state["phase"] = "pre_season"
        state["qualifying_results"] = []
        state["live_session"] = None
        state["last_updated"] = datetime.utcnow().isoformat()
        save_state(state)
        return True
    return False


def build_race_entries(circuit_id: str, qualifying_results: list | None = None) -> list:
    entries = []
    for driver in GRID_2026:
        driver_id = driver["driver_id"]
        q_pos = 10
        if qualifying_results:
            for i, r in enumerate(qualifying_results):
                if r.get("driver_id") == driver_id:
                    q_pos = i + 1
                    break
        entries.append({
            "driver_id": driver_id,
            "driver_code": driver["driver_code"],
            "constructor_id": driver["constructor_id"],
            "number": driver["number"],
            "circuit_id": circuit_id,
            "grid_position": q_pos,
            "qualifying_position": q_pos,
            "qualifying_gap_seconds": (q_pos - 1) * 0.22,
            "recent_form": 8.0,
            "circuit_hist_avg": 8.0,
            "prev_driver_champ_pos": 10,
            "prev_constructor_champ_pos": 5,
            "dnf_rate": 0.07,
            "sprint_position_norm": 0.5,
            "practice_delta_norm": (q_pos - 1) * 0.03,
        })
    return entries
