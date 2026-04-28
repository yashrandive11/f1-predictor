# Real-Time F1 Manager Dock Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Full rewrite into a broadcast-style real-time dock — animated driver dots on a live track map, full weekend session coverage (FP1–Race), SSE-driven at ~2Hz, with an ML predictions panel always visible.

**Architecture:** FastAPI backend gains SSE streaming, pre-baked SVG track paths from historical OpenF1 location data, and three new REST endpoints. Next.js frontend is fully replaced with a three-column dock (SessionPanel | TrackMap | PredictionsPanel) using Framer Motion for dot animation and native `EventSource` for SSE.

**Tech Stack:** Python 3.11 / FastAPI / httpx / pytest / pytest-asyncio — Next.js 16 / React 19 / Framer Motion / Tailwind CSS v4 / TypeScript

---

## File Map

### Backend — new/modified
| File | Action | Purpose |
|------|--------|---------|
| `backend/requirements.txt` | Modify | Add pytest, pytest-asyncio |
| `backend/config.py` | Modify | Add TRACK_PATHS_DIR |
| `backend/openf1_client.py` | Modify | Add get_car_positions, get_session_schedule |
| `backend/generate_track_paths.py` | Create | One-time CLI: fetch OpenF1 location data → normalized JSON |
| `backend/track_paths/{circuit_id}.json` | Create (24 files) | Pre-baked track polylines with normalization bounds |
| `backend/main.py` | Modify | Add /api/tracks/{circuit_id}, /api/live/positions, /api/weekend, /api/live/stream |
| `backend/tests/test_openf1_additions.py` | Create | Tests for new openf1_client functions |
| `backend/tests/test_new_endpoints.py` | Create | Tests for new API endpoints |

### Frontend — full rewrite
| File | Action | Purpose |
|------|--------|---------|
| `frontend/src/lib/types.ts` | Create | All shared TypeScript interfaces |
| `frontend/src/lib/teamColors.ts` | Create | constructor_id → hex color map |
| `frontend/src/lib/api.ts` | Create (replaces old) | Typed fetch helpers + SSE URL |
| `frontend/src/hooks/useLiveStream.ts` | Create | EventSource hook with reconnect |
| `frontend/src/hooks/useWeekend.ts` | Create | Polls /api/weekend every 30s |
| `frontend/src/components/DriverDot.tsx` | Create | Animated SVG circle + hover tooltip |
| `frontend/src/components/TrackMap.tsx` | Create | SVG track outline + 20 driver dots |
| `frontend/src/components/CountdownTimer.tsx` | Create | Countdown to next session |
| `frontend/src/components/WeekendSchedule.tsx` | Create | Session list (type, time, status) |
| `frontend/src/components/SessionPanel.tsx` | Create | Left panel: live session info or schedule |
| `frontend/src/components/PredictionsPanel.tsx` | Create | Right panel: win probability ranking |
| `frontend/src/app/globals.css` | Replace | Dark theme reset + F1 color tokens |
| `frontend/src/app/layout.tsx` | Replace | Minimal shell, no old Header/LiveIndicator |
| `frontend/src/app/page.tsx` | Replace | Three-column dock wiring |

### Frontend — deleted
`src/components/PredictionCard.tsx`, `Header.tsx`, `LiveIndicator.tsx`, `RaceCard.tsx`, `MetricsPanel.tsx`  
`src/app/calendar/page.tsx`, `src/app/stats/page.tsx`  
`src/lib/constants.ts` (old api.ts replaced)

---

## Task 1: Backend test infrastructure + openf1_client additions

**Files:**
- Modify: `backend/requirements.txt`
- Modify: `backend/config.py`
- Modify: `backend/openf1_client.py`
- Create: `backend/tests/__init__.py`
- Create: `backend/tests/test_openf1_additions.py`

- [ ] **Step 1: Add test dependencies to requirements.txt**

Append to `backend/requirements.txt`:
```
pytest==8.2.0
pytest-asyncio==0.23.7
pytest-httpx==0.30.0
```

- [ ] **Step 2: Add TRACK_PATHS_DIR to config.py**

In `backend/config.py`, after the existing `MODEL_DIR` line, add:
```python
TRACK_PATHS_DIR = Path(__file__).parent / "track_paths"
TRACK_PATHS_DIR.mkdir(parents=True, exist_ok=True)
```

- [ ] **Step 3: Install new test deps**

```bash
cd backend
pip install pytest==8.2.0 pytest-asyncio==0.23.7 pytest-httpx==0.30.0
```

Expected: installs without error.

- [ ] **Step 4: Create tests/__init__.py**

Create `backend/tests/__init__.py` as an empty file.

- [ ] **Step 5: Write failing tests for new openf1_client functions**

Create `backend/tests/test_openf1_additions.py`:
```python
import pytest
import pytest_asyncio
from unittest.mock import AsyncMock, patch

pytestmark = pytest.mark.asyncio


async def test_get_car_positions_returns_latest_per_driver():
    from openf1_client import get_car_positions
    mock_data = [
        {"driver_number": 1, "x": 100.0, "y": 200.0, "date": "2024-01-01T12:00:00"},
        {"driver_number": 1, "x": 110.0, "y": 210.0, "date": "2024-01-01T12:00:01"},
        {"driver_number": 4, "x": 50.0, "y": 80.0, "date": "2024-01-01T12:00:00"},
    ]
    with patch("openf1_client._get", new=AsyncMock(return_value=mock_data)):
        result = await get_car_positions(9999)
    assert len(result) == 2
    driver1 = next(r for r in result if r["driver_number"] == 1)
    assert driver1["x"] == 110.0


async def test_get_car_positions_returns_empty_on_error():
    from openf1_client import get_car_positions
    with patch("openf1_client._get", new=AsyncMock(side_effect=Exception("network"))):
        result = await get_car_positions(9999)
    assert result == []


async def test_get_session_schedule_returns_sessions():
    from openf1_client import get_session_schedule
    mock_data = [
        {"session_key": 1, "session_type": "Race", "circuit_short_name": "Bahrain"},
        {"session_key": 2, "session_type": "Qualifying", "circuit_short_name": "Bahrain"},
    ]
    with patch("openf1_client._get", new=AsyncMock(return_value=mock_data)):
        result = await get_session_schedule(2024, "bahrain")
    assert len(result) == 2


async def test_get_session_schedule_returns_empty_on_error():
    from openf1_client import get_session_schedule
    with patch("openf1_client._get", new=AsyncMock(side_effect=Exception("timeout"))):
        result = await get_session_schedule(2024, "bahrain")
    assert result == []
```

- [ ] **Step 6: Run tests to verify they fail**

```bash
cd backend && python -m pytest tests/test_openf1_additions.py -v
```

Expected: 4 failures with `ImportError: cannot import name 'get_car_positions'`

- [ ] **Step 7: Implement get_car_positions and get_session_schedule in openf1_client.py**

Append to `backend/openf1_client.py`:
```python

async def get_car_positions(session_key: int) -> list:
    """Fetch latest location for all drivers; returns one entry per driver (most recent)."""
    try:
        data = await _get("/location", {"session_key": session_key})
        latest: dict[int, dict] = {}
        for entry in data:
            d = entry.get("driver_number")
            if d:
                latest[d] = entry
        return list(latest.values())
    except Exception:
        return []


async def get_session_schedule(year: int, circuit_short_name: str) -> list:
    """Fetch all sessions for a race weekend by year and circuit_short_name."""
    try:
        data = await _get("/sessions", {"year": year, "circuit_short_name": circuit_short_name})
        return data or []
    except Exception:
        return []
```

- [ ] **Step 8: Run tests to verify they pass**

```bash
cd backend && python -m pytest tests/test_openf1_additions.py -v
```

Expected: 4 PASSED

- [ ] **Step 9: Commit**

```bash
git add backend/requirements.txt backend/config.py backend/openf1_client.py backend/tests/
git commit -m "feat(backend): add openf1 car position and session schedule helpers"
```

---

## Task 2: Track path generation script

**Files:**
- Create: `backend/generate_track_paths.py`
- Create: `backend/track_paths/` (populated by running the script)

- [ ] **Step 1: Create generate_track_paths.py**

Create `backend/generate_track_paths.py`:
```python
"""
One-time CLI script: fetch OpenF1 historical location data for each circuit,
extract one representative lap, normalize to 0-1 space, simplify with RDP,
save as backend/track_paths/{circuit_id}.json.

Usage: python generate_track_paths.py [--dry-run]
Requires internet access to api.openf1.org.
"""
import asyncio
import json
import math
import sys
from pathlib import Path

import httpx

OUTPUT_DIR = Path(__file__).parent / "track_paths"
BASE = "https://api.openf1.org/v1"
TIMEOUT = 30.0

# Maps our circuit_id → OpenF1 circuit_short_name
CIRCUIT_MAP = {
    "albert_park": "Albert Park",
    "bahrain": "Bahrain",
    "jeddah": "Jeddah",
    "suzuka": "Suzuka",
    "shanghai": "Shanghai",
    "miami": "Miami",
    "imola": "Imola",
    "monaco": "Monaco",
    "barcelona": "Catalunya",
    "villeneuve": "Villeneuve",
    "red_bull_ring": "Red Bull Ring",
    "silverstone": "Silverstone",
    "hungaroring": "Hungaroring",
    "spa": "Spa-Francorchamps",
    "zandvoort": "Zandvoort",
    "monza": "Monza",
    "baku": "Baku",
    "marina_bay": "Marina Bay",
    "cota": "Circuit of the Americas",
    "rodriguez": "Rodríguez",
    "interlagos": "Interlagos",
    "las_vegas": "Las Vegas",
    "losail": "Lusail",
    "yas_marina": "Yas Marina",
}

CIRCUIT_NAMES = {
    "albert_park": "Australian Grand Prix",
    "bahrain": "Bahrain Grand Prix",
    "jeddah": "Saudi Arabian Grand Prix",
    "suzuka": "Japanese Grand Prix",
    "shanghai": "Chinese Grand Prix",
    "miami": "Miami Grand Prix",
    "imola": "Emilia Romagna Grand Prix",
    "monaco": "Monaco Grand Prix",
    "barcelona": "Spanish Grand Prix",
    "villeneuve": "Canadian Grand Prix",
    "red_bull_ring": "Austrian Grand Prix",
    "silverstone": "British Grand Prix",
    "hungaroring": "Hungarian Grand Prix",
    "spa": "Belgian Grand Prix",
    "zandvoort": "Dutch Grand Prix",
    "monza": "Italian Grand Prix",
    "baku": "Azerbaijan Grand Prix",
    "marina_bay": "Singapore Grand Prix",
    "cota": "United States Grand Prix",
    "rodriguez": "Mexico City Grand Prix",
    "interlagos": "São Paulo Grand Prix",
    "las_vegas": "Las Vegas Grand Prix",
    "losail": "Qatar Grand Prix",
    "yas_marina": "Abu Dhabi Grand Prix",
}


async def _get(path: str, params: dict) -> list:
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        r = await client.get(f"{BASE}{path}", params=params)
        r.raise_for_status()
        return r.json()


def rdp_simplify(points: list[tuple[float, float]], epsilon: float) -> list[tuple[float, float]]:
    """Ramer-Douglas-Peucker polyline simplification."""
    if len(points) <= 2:
        return points
    start, end = points[0], points[-1]
    dx = end[0] - start[0]
    dy = end[1] - start[1]
    line_len = math.sqrt(dx * dx + dy * dy)
    max_dist, max_idx = 0.0, 0
    for i in range(1, len(points) - 1):
        if line_len == 0:
            dist = math.sqrt((points[i][0] - start[0]) ** 2 + (points[i][1] - start[1]) ** 2)
        else:
            dist = abs(dy * points[i][0] - dx * points[i][1] + end[0] * start[1] - end[1] * start[0]) / line_len
        if dist > max_dist:
            max_dist, max_idx = dist, i
    if max_dist > epsilon:
        left = rdp_simplify(points[: max_idx + 1], epsilon)
        right = rdp_simplify(points[max_idx:], epsilon)
        return left[:-1] + right
    return [start, end]


def normalize_points(raw: list[tuple[float, float]]) -> tuple[list[tuple[float, float]], dict]:
    """Normalize points to 0-1; return normalized points and original bounds."""
    xs = [p[0] for p in raw]
    ys = [p[1] for p in raw]
    x_min, x_max = min(xs), max(xs)
    y_min, y_max = min(ys), max(ys)
    x_range = x_max - x_min or 1.0
    y_range = y_max - y_min or 1.0
    normalized = [((p[0] - x_min) / x_range, (p[1] - y_min) / y_range) for p in raw]
    bounds = {"x_min": x_min, "x_max": x_max, "y_min": y_min, "y_max": y_max}
    return normalized, bounds


async def find_race_session_key(circuit_short_name: str, year: int = 2024) -> int | None:
    """Find the race session key for a circuit."""
    try:
        sessions = await _get("/sessions", {"year": year, "circuit_short_name": circuit_short_name, "session_type": "Race"})
        if sessions:
            return sessions[0]["session_key"]
        # fallback to 2023
        sessions = await _get("/sessions", {"year": year - 1, "circuit_short_name": circuit_short_name, "session_type": "Race"})
        return sessions[0]["session_key"] if sessions else None
    except Exception as e:
        print(f"  [WARN] Could not find session for {circuit_short_name}: {e}")
        return None


async def fetch_lap_points(session_key: int) -> list[tuple[float, float]] | None:
    """Fetch location data; pick driver with most records; extract median-duration lap."""
    try:
        # Get all location data
        locations = await _get("/location", {"session_key": session_key})
        if not locations:
            return None
        # Group by driver
        by_driver: dict[int, list] = {}
        for loc in locations:
            d = loc.get("driver_number")
            if d and loc.get("x") is not None and loc.get("y") is not None:
                by_driver.setdefault(d, []).append(loc)
        if not by_driver:
            return None
        # Pick driver with most records
        best_driver = max(by_driver, key=lambda d: len(by_driver[d]))
        driver_locs = sorted(by_driver[best_driver], key=lambda l: l["date"])

        # Get lap times for this driver to find the median lap
        laps = await _get("/laps", {"session_key": session_key, "driver_number": best_driver})
        if not laps:
            # No lap data: just use all location points
            return [(loc["x"], loc["y"]) for loc in driver_locs]

        valid_laps = [l for l in laps if l.get("lap_duration") and l.get("lap_number", 0) > 2]
        if not valid_laps:
            return [(loc["x"], loc["y"]) for loc in driver_locs]

        durations = sorted(l["lap_duration"] for l in valid_laps)
        median_duration = durations[len(durations) // 2]
        # Find the lap closest to median
        target_lap = min(valid_laps, key=lambda l: abs(l["lap_duration"] - median_duration))
        lap_start = target_lap.get("date_start") or target_lap.get("date")
        lap_num = target_lap.get("lap_number")

        # Find next lap's start to bound the location data
        next_lap = next((l for l in valid_laps if l.get("lap_number") == lap_num + 1), None)
        lap_end = (next_lap.get("date_start") or next_lap.get("date")) if next_lap else None

        lap_locs = [
            loc for loc in driver_locs
            if lap_start and loc["date"] >= lap_start and (not lap_end or loc["date"] < lap_end)
        ]
        if len(lap_locs) < 50:
            # Lap boundary detection failed; fall back to all points
            return [(loc["x"], loc["y"]) for loc in driver_locs]
        return [(loc["x"], loc["y"]) for loc in lap_locs]
    except Exception as e:
        print(f"  [WARN] fetch_lap_points failed: {e}")
        return None


async def process_circuit(circuit_id: str, dry_run: bool = False) -> bool:
    short_name = CIRCUIT_MAP.get(circuit_id)
    if not short_name:
        print(f"  [SKIP] No short name mapping for {circuit_id}")
        return False
    print(f"Processing {circuit_id} ({short_name})...")
    session_key = await find_race_session_key(short_name)
    if not session_key:
        print(f"  [FAIL] No session key found for {circuit_id}")
        return False
    print(f"  session_key={session_key}")
    raw_points = await fetch_lap_points(session_key)
    if not raw_points or len(raw_points) < 20:
        print(f"  [FAIL] Not enough location data for {circuit_id}")
        return False
    normalized, bounds = normalize_points(raw_points)
    # Simplify: epsilon 0.005 in normalized space
    simplified = rdp_simplify(normalized, epsilon=0.005)
    print(f"  {len(raw_points)} → {len(simplified)} points after RDP")
    output = {
        "circuit_id": circuit_id,
        "name": CIRCUIT_NAMES.get(circuit_id, circuit_id),
        "points": [[round(p[0], 6), round(p[1], 6)] for p in simplified],
        "bounds": {k: round(v, 4) for k, v in bounds.items()},
    }
    if not dry_run:
        OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
        out_path = OUTPUT_DIR / f"{circuit_id}.json"
        out_path.write_text(json.dumps(output, indent=2))
        print(f"  Saved to {out_path}")
    return True


async def main():
    dry_run = "--dry-run" in sys.argv
    if dry_run:
        print("DRY RUN — no files will be written")
    from calendar_2026 import CALENDAR_2026
    circuit_ids = list({r["circuit_id"] for r in CALENDAR_2026})
    ok, fail = 0, 0
    for cid in sorted(circuit_ids):
        success = await process_circuit(cid, dry_run=dry_run)
        if success:
            ok += 1
        else:
            fail += 1
        await asyncio.sleep(0.5)  # polite rate limiting
    print(f"\nDone: {ok} succeeded, {fail} failed")


if __name__ == "__main__":
    asyncio.run(main())
```

- [ ] **Step 2: Run the script to generate track path files**

```bash
cd backend && python generate_track_paths.py
```

Expected: processes 24 circuits, prints success/fail per circuit, creates `backend/track_paths/*.json`. Some circuits may fail if OpenF1 lacks 2024 data — this is non-fatal.

- [ ] **Step 3: Verify at least one output file looks correct**

```bash
python -c "import json; d=json.load(open('track_paths/bahrain.json')); print(len(d['points']), 'points', d['bounds'])"
```

Expected: something like `287 points {'x_min': -245.3, 'x_max': 380.1, ...}`

- [ ] **Step 4: Commit**

```bash
git add backend/generate_track_paths.py backend/track_paths/
git commit -m "feat(backend): add track path generation script and pre-baked circuit paths"
```

---

## Task 3: New backend API endpoints

**Files:**
- Modify: `backend/main.py`
- Create: `backend/tests/test_new_endpoints.py`

- [ ] **Step 1: Write failing tests for new endpoints**

Create `backend/tests/test_new_endpoints.py`:
```python
import pytest
import json
from pathlib import Path
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient

pytestmark = pytest.mark.asyncio


def get_client():
    from main import app
    return TestClient(app)


def test_get_track_path_known_circuit(tmp_path, monkeypatch):
    from config import TRACK_PATHS_DIR
    # Write a fake track file
    fake = {"circuit_id": "bahrain", "name": "Bahrain", "points": [[0.1, 0.2]], "bounds": {"x_min": 0, "x_max": 1, "y_min": 0, "y_max": 1}}
    track_file = TRACK_PATHS_DIR / "bahrain.json"
    track_file.write_text(json.dumps(fake))
    client = get_client()
    r = client.get("/api/tracks/bahrain")
    assert r.status_code == 200
    data = r.json()
    assert data["circuit_id"] == "bahrain"
    assert len(data["points"]) == 1


def test_get_track_path_unknown_circuit():
    client = get_client()
    r = client.get("/api/tracks/nonexistent_circuit")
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
    # Each session must have type, name, start_time, status
    for s in data["sessions"]:
        assert "type" in s
        assert "name" in s
        assert "start_time" in s
        assert "status" in s
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd backend && python -m pytest tests/test_new_endpoints.py -v
```

Expected: 4 failures — endpoints don't exist yet.

- [ ] **Step 3: Add new endpoints to main.py**

Add the following imports at the top of `backend/main.py` (after existing imports):
```python
import asyncio
from config import TRACK_PATHS_DIR
```

Then add these endpoints after the existing `# ---- Scheduler ----` section:

```python
# ---- Tracks ----
@app.get("/api/tracks/{circuit_id}")
def get_track_path(circuit_id: str):
    path = TRACK_PATHS_DIR / f"{circuit_id}.json"
    if not path.exists():
        raise HTTPException(404, f"Track path not found for circuit: {circuit_id}")
    return json.loads(path.read_text())


# ---- Live positions ----
@app.get("/api/live/positions")
async def live_positions():
    state = get_state()
    live_session = state.get("live_session")
    positions = []
    is_live = False
    session_type = None

    if live_session and live_session.get("live"):
        from openf1_client import get_car_positions
        session_key = live_session["key"]
        raw = await get_car_positions(session_key)
        race = get_current_race()
        if raw and race:
            track_file = TRACK_PATHS_DIR / f"{race['circuit_id']}.json"
            if track_file.exists():
                bounds = json.loads(track_file.read_text()).get("bounds", {})
                x_min = bounds.get("x_min", 0)
                x_max = bounds.get("x_max", 1)
                y_min = bounds.get("y_min", 0)
                y_max = bounds.get("y_max", 1)
                x_range = (x_max - x_min) or 1.0
                y_range = (y_max - y_min) or 1.0
                for entry in raw:
                    if entry.get("x") is not None and entry.get("y") is not None:
                        positions.append({
                            "driver_number": entry["driver_number"],
                            "x": (entry["x"] - x_min) / x_range,
                            "y": (entry["y"] - y_min) / y_range,
                            "session_type": live_session.get("type", "unknown"),
                        })
        is_live = True
        session_type = live_session.get("type")

    return {"positions": positions, "is_live": is_live, "session_type": session_type,
            "session_key": live_session.get("key") if live_session else None}


# ---- Weekend schedule ----
def _derive_weekend_sessions(race: dict, state: dict) -> list[dict]:
    """Derive session schedule from race date. Race is on Sunday; work backwards."""
    from datetime import datetime, timedelta, timezone
    race_dt = datetime.fromisoformat(race["date"]).replace(hour=13, minute=0, tzinfo=timezone.utc)
    now = datetime.now(timezone.utc)

    def status(dt: datetime) -> str:
        if dt > now:
            return "upcoming"
        elif (now - dt).total_seconds() < 7200:
            return "live"
        return "completed"

    sessions = [
        {"type": "fp1",        "name": "Free Practice 1", "start_time": (race_dt - timedelta(days=2, hours=3, minutes=30)).isoformat()},
        {"type": "fp2",        "name": "Free Practice 2", "start_time": (race_dt - timedelta(days=2)).isoformat()},
        {"type": "fp3",        "name": "Free Practice 3", "start_time": (race_dt - timedelta(days=1, hours=0, minutes=30)).isoformat()},
        {"type": "qualifying", "name": "Qualifying",      "start_time": (race_dt - timedelta(days=1, hours=-3)).isoformat()},
        {"type": "race",       "name": "Race",            "start_time": race_dt.isoformat()},
    ]
    live_stype = (state.get("live_session") or {}).get("type", "")
    for s in sessions:
        dt = datetime.fromisoformat(s["start_time"])
        if live_stype and live_stype in s["type"]:
            s["status"] = "live"
        else:
            s["status"] = status(dt)
    return sessions


@app.get("/api/weekend")
def get_weekend():
    race = get_current_race()
    if not race:
        return {"race": None, "sessions": [], "current_session": None, "next_session": None}
    state = get_state()
    sessions = _derive_weekend_sessions(race, state)
    current = next((s for s in sessions if s["status"] == "live"), None)
    upcoming = [s for s in sessions if s["status"] == "upcoming"]
    next_session = upcoming[0] if upcoming else None
    return {"race": race, "sessions": sessions, "current_session": current, "next_session": next_session}


# ---- SSE live stream ----
@app.get("/api/live/stream")
async def live_stream(request: Request):
    async def generator():
        while True:
            if await request.is_disconnected():
                break
            state = get_state()
            live_session = state.get("live_session")
            if live_session and live_session.get("live"):
                from openf1_client import get_car_positions
                session_key = live_session["key"]
                raw = await get_car_positions(session_key)
                race = get_current_race()
                if raw and race:
                    track_file = TRACK_PATHS_DIR / f"{race['circuit_id']}.json"
                    if track_file.exists():
                        bounds = json.loads(track_file.read_text()).get("bounds", {})
                        x_min = bounds.get("x_min", 0)
                        x_max = bounds.get("x_max", 1)
                        y_min = bounds.get("y_min", 0)
                        y_max = bounds.get("y_max", 1)
                        x_range = (x_max - x_min) or 1.0
                        y_range = (y_max - y_min) or 1.0
                        for entry in raw:
                            if entry.get("x") is not None and entry.get("y") is not None:
                                pos = {
                                    "driver_number": entry["driver_number"],
                                    "x": round((entry["x"] - x_min) / x_range, 6),
                                    "y": round((entry["y"] - y_min) / y_range, 6),
                                    "session_type": live_session.get("type", "unknown"),
                                }
                                yield f"event: position\ndata: {json.dumps(pos)}\n\n"
                session_data = {
                    "type": live_session.get("type", "unknown"),
                    "lap": state.get("current_lap", 0),
                    "total_laps": state.get("total_laps", 0),
                    "status": "live",
                }
                yield f"event: session\ndata: {json.dumps(session_data)}\n\n"
            else:
                yield f"event: heartbeat\ndata: {json.dumps({'ts': datetime.utcnow().isoformat()})}\n\n"
            await asyncio.sleep(0.5)

    return StreamingResponse(
        generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no", "Connection": "keep-alive"},
    )
```

Also add `Request` to the FastAPI import at top of main.py:
```python
from fastapi import FastAPI, HTTPException, BackgroundTasks, Request
```

And add `StreamingResponse` to the FastAPI responses import:
```python
from fastapi.responses import StreamingResponse
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd backend && python -m pytest tests/test_new_endpoints.py -v
```

Expected: 4 PASSED

- [ ] **Step 5: Commit**

```bash
git add backend/main.py backend/tests/test_new_endpoints.py
git commit -m "feat(backend): add /api/tracks, /api/live/positions, /api/weekend, /api/live/stream endpoints"
```

---

## Task 4: Frontend foundation — types, teamColors, api

**Files:**
- Create: `frontend/src/lib/types.ts`
- Create: `frontend/src/lib/teamColors.ts`
- Create: `frontend/src/lib/api.ts` (replaces old)

> Frontend has no test framework configured. Verify each component visually in `next dev`.

- [ ] **Step 1: Delete old frontend lib files**

```bash
rm "frontend/src/lib/constants.ts"
```

(The old `api.ts` will be replaced in Step 4.)

- [ ] **Step 2: Create types.ts**

Create `frontend/src/lib/types.ts`:
```typescript
export interface CarPosition {
  driver_number: number;
  x: number;
  y: number;
  session_type: string;
}

export interface SessionState {
  type: string;
  lap: number;
  total_laps: number;
  status: "upcoming" | "live" | "completed";
}

export interface Session {
  type: string;
  name: string;
  start_time: string;
  status: "upcoming" | "live" | "completed";
}

export interface Race {
  round: number;
  name: string;
  circuit_id: string;
  location: string;
  date: string;
  country: string;
}

export interface WeekendResponse {
  race: Race | null;
  sessions: Session[];
  current_session: Session | null;
  next_session: Session | null;
}

export interface Driver {
  driver_id: string;
  driver_code: string;
  constructor_id: string;
  number: number;
}

export interface Prediction {
  driver_id: string;
  driver_code: string;
  constructor_id: string;
  number: number;
  win_probability: number;
  predicted_position: number;
}

export interface PredictionsResponse {
  race: Race | null;
  phase: string;
  predictions: Prediction[];
  qualifying_results: unknown[];
  live_session: { key: number; type: string; live: boolean } | null;
  last_updated: string | null;
}

export interface TrackPath {
  circuit_id: string;
  name: string;
  points: [number, number][];
  bounds: { x_min: number; x_max: number; y_min: number; y_max: number };
}

export interface LivePositionsResponse {
  positions: CarPosition[];
  session_key: number | null;
  session_type: string | null;
  is_live: boolean;
}
```

- [ ] **Step 3: Create teamColors.ts**

Create `frontend/src/lib/teamColors.ts`:
```typescript
const TEAM_COLORS: Record<string, string> = {
  red_bull: "#3671C6",
  mclaren: "#FF8000",
  ferrari: "#E8002D",
  mercedes: "#27F4D2",
  aston_martin: "#229971",
  williams: "#64C4FF",
  red_bull_racing_b: "#6692FF",
  sauber: "#52E252",
  haas: "#B6BABD",
  alpine: "#FF87BC",
};

export function getTeamColor(constructorId: string): string {
  return TEAM_COLORS[constructorId] ?? "#FFFFFF";
}
```

- [ ] **Step 4: Create api.ts**

Create `frontend/src/lib/api.ts`:
```typescript
const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function fetchJSON<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`API ${path} returned ${res.status}`);
  return res.json();
}

export function getSSEUrl(): string {
  return `${BASE}/api/live/stream`;
}
```

- [ ] **Step 5: Commit**

```bash
git add frontend/src/lib/
git commit -m "feat(frontend): add types, teamColors, and api foundation"
```

---

## Task 5: useLiveStream hook

**Files:**
- Create: `frontend/src/hooks/useLiveStream.ts`

- [ ] **Step 1: Create useLiveStream.ts**

```bash
mkdir -p frontend/src/hooks
```

Create `frontend/src/hooks/useLiveStream.ts`:
```typescript
"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { getSSEUrl } from "@/lib/api";
import type { CarPosition, SessionState } from "@/lib/types";

export interface LiveStreamState {
  positions: Map<number, CarPosition>;
  sessionState: SessionState | null;
  isLive: boolean;
  isConnected: boolean;
}

export function useLiveStream(): LiveStreamState {
  const [positions, setPositions] = useState<Map<number, CarPosition>>(new Map());
  const [sessionState, setSessionState] = useState<SessionState | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const esRef = useRef<EventSource | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryDelayRef = useRef(1000);

  const connect = useCallback(() => {
    if (esRef.current) {
      esRef.current.close();
    }
    const es = new EventSource(getSSEUrl());
    esRef.current = es;

    es.onopen = () => {
      setIsConnected(true);
      retryDelayRef.current = 1000;
    };

    es.addEventListener("position", (e: MessageEvent) => {
      const pos: CarPosition = JSON.parse(e.data);
      setPositions((prev) => {
        const next = new Map(prev);
        next.set(pos.driver_number, pos);
        return next;
      });
      setIsLive(true);
    });

    es.addEventListener("session", (e: MessageEvent) => {
      const state: SessionState = JSON.parse(e.data);
      setSessionState(state);
      setIsLive(state.status === "live");
    });

    es.addEventListener("heartbeat", () => {
      setIsLive(false);
    });

    es.onerror = () => {
      setIsConnected(false);
      es.close();
      esRef.current = null;
      const delay = Math.min(retryDelayRef.current, 30000);
      retryDelayRef.current = delay * 2;
      retryRef.current = setTimeout(connect, delay);
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      esRef.current?.close();
      if (retryRef.current) clearTimeout(retryRef.current);
    };
  }, [connect]);

  return { positions, sessionState, isLive, isConnected };
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/hooks/useLiveStream.ts
git commit -m "feat(frontend): add useLiveStream SSE hook with exponential backoff reconnect"
```

---

## Task 6: useWeekend hook

**Files:**
- Create: `frontend/src/hooks/useWeekend.ts`

- [ ] **Step 1: Create useWeekend.ts**

Create `frontend/src/hooks/useWeekend.ts`:
```typescript
"use client";
import { useEffect, useState, useCallback } from "react";
import { fetchJSON } from "@/lib/api";
import type { WeekendResponse } from "@/lib/types";

const POLL_MS = 30_000;

export function useWeekend() {
  const [data, setData] = useState<WeekendResponse | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchJSON<WeekendResponse>("/api/weekend");
      setData(res);
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  return {
    race: data?.race ?? null,
    sessions: data?.sessions ?? [],
    currentSession: data?.current_session ?? null,
    nextSession: data?.next_session ?? null,
    error,
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/hooks/useWeekend.ts
git commit -m "feat(frontend): add useWeekend hook polling /api/weekend every 30s"
```

---

## Task 7: DriverDot component

**Files:**
- Create: `frontend/src/components/DriverDot.tsx`

- [ ] **Step 1: Create DriverDot.tsx**

Create `frontend/src/components/DriverDot.tsx`:
```typescript
"use client";
import { motion } from "framer-motion";
import type { Prediction } from "@/lib/types";

interface Props {
  driverNumber: number;
  driverCode: string;
  constructorId: string;
  color: string;
  cx: number;
  cy: number;
  prediction?: Prediction;
  onHover: (driverNumber: number | null, cx: number, cy: number) => void;
}

export default function DriverDot({ driverNumber, driverCode, color, cx, cy, prediction, onHover }: Props) {
  return (
    <motion.g
      animate={{ x: cx, y: cy }}
      transition={{ duration: 0.35, ease: "linear" }}
      onHoverStart={() => onHover(driverNumber, cx, cy)}
      onHoverEnd={() => onHover(null, 0, 0)}
      style={{ cursor: "pointer" }}
    >
      <motion.circle
        r={8}
        fill={color}
        stroke="white"
        strokeWidth={1.5}
        whileHover={{ r: 11 }}
        transition={{ duration: 0.15 }}
      />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={7}
        fontWeight="bold"
        fill="white"
        pointerEvents="none"
      >
        {driverNumber}
      </text>
    </motion.g>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/components/DriverDot.tsx
git commit -m "feat(frontend): add DriverDot animated SVG component"
```

---

## Task 8: TrackMap component

**Files:**
- Create: `frontend/src/components/TrackMap.tsx`

- [ ] **Step 1: Create TrackMap.tsx**

Create `frontend/src/components/TrackMap.tsx`:
```typescript
"use client";
import { useEffect, useState, useRef } from "react";
import { fetchJSON } from "@/lib/api";
import { getTeamColor } from "@/lib/teamColors";
import DriverDot from "./DriverDot";
import type { TrackPath, CarPosition, Prediction, Driver } from "@/lib/types";

interface TooltipData {
  driverNumber: number;
  x: number;
  y: number;
}

interface Props {
  circuitId: string | undefined;
  positions: Map<number, CarPosition>;
  drivers: Driver[];
  predictions: Prediction[];
  isLive: boolean;
}

export default function TrackMap({ circuitId, positions, drivers, predictions, isLive }: Props) {
  const [trackPath, setTrackPath] = useState<TrackPath | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [svgSize, setSvgSize] = useState({ w: 800, h: 600 });

  useEffect(() => {
    if (!circuitId) return;
    setLoadError(false);
    fetchJSON<TrackPath>(`/api/tracks/${circuitId}`)
      .then(setTrackPath)
      .catch(() => setLoadError(true));
  }, [circuitId]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      setSvgSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleHover = (driverNumber: number | null, cx: number, cy: number) => {
    setTooltip(driverNumber ? { driverNumber, x: cx, y: cy } : null);
  };

  const trackPoints = trackPath?.points ?? [];
  const polylineStr = trackPoints
    .map(([x, y]) => `${x * svgSize.w},${y * svgSize.h}`)
    .join(" ");

  const tooltipDriver = tooltip
    ? drivers.find((d) => d.number === tooltip.driverNumber)
    : null;
  const tooltipPred = tooltipDriver
    ? predictions.find((p) => p.driver_id === tooltipDriver.driver_id)
    : null;

  return (
    <div ref={containerRef} className="relative w-full h-full">
      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center text-white/40 text-sm">
          Track data unavailable for this circuit
        </div>
      )}

      <svg
        width={svgSize.w}
        height={svgSize.h}
        className="w-full h-full"
        style={{ opacity: isLive ? 1 : 0.4 }}
      >
        {/* Track outline */}
        {trackPoints.length > 0 && (
          <polyline
            points={polylineStr}
            fill="none"
            stroke="#444"
            strokeWidth={12}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {trackPoints.length > 0 && (
          <polyline
            points={polylineStr}
            fill="none"
            stroke="#666"
            strokeWidth={8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Driver dots */}
        {drivers.map((driver) => {
          const pos = positions.get(driver.number);
          if (!pos) return null;
          return (
            <DriverDot
              key={driver.number}
              driverNumber={driver.number}
              driverCode={driver.driver_code}
              constructorId={driver.constructor_id}
              color={getTeamColor(driver.constructor_id)}
              cx={pos.x * svgSize.w}
              cy={pos.y * svgSize.h}
              prediction={predictions.find((p) => p.driver_id === driver.driver_id)}
              onHover={handleHover}
            />
          );
        })}
      </svg>

      {/* Hover tooltip */}
      {tooltip && tooltipDriver && (
        <div
          className="absolute z-20 pointer-events-none bg-black/90 border border-white/20 rounded-lg px-3 py-2 text-xs text-white min-w-[140px]"
          style={{
            left: Math.min(tooltip.x + 16, svgSize.w - 160),
            top: Math.max(tooltip.y - 60, 8),
          }}
        >
          <div className="font-bold text-sm">{tooltipDriver.driver_code}</div>
          <div className="text-white/60">{tooltipDriver.driver_id.replace(/_/g, " ")}</div>
          {tooltipPred && (
            <>
              <div className="mt-1 text-white/80">
                Pred: P{tooltipPred.predicted_position}
              </div>
              <div className="text-white/80">
                Win: {(tooltipPred.win_probability * 100).toFixed(1)}%
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/components/TrackMap.tsx
git commit -m "feat(frontend): add TrackMap SVG component with animated driver dots and hover tooltip"
```

---

## Task 9: CountdownTimer and WeekendSchedule components

**Files:**
- Create: `frontend/src/components/CountdownTimer.tsx`
- Create: `frontend/src/components/WeekendSchedule.tsx`

- [ ] **Step 1: Create CountdownTimer.tsx**

Create `frontend/src/components/CountdownTimer.tsx`:
```typescript
"use client";
import { useEffect, useState } from "react";
import type { Session } from "@/lib/types";

interface Props {
  nextSession: Session | null;
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return "00:00:00";
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (d > 0) return `${d}d ${h.toString().padStart(2, "0")}h ${m.toString().padStart(2, "0")}m`;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export default function CountdownTimer({ nextSession }: Props) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!nextSession) return;
    const tick = () => {
      const diff = new Date(nextSession.start_time).getTime() - Date.now();
      setRemaining(Math.max(0, diff));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [nextSession]);

  if (!nextSession) return null;

  return (
    <div className="flex flex-col items-center justify-center gap-2 text-center">
      <div className="text-white/40 text-xs uppercase tracking-widest">
        {nextSession.name} in
      </div>
      <div className="text-4xl font-mono font-bold text-white tabular-nums">
        {formatCountdown(remaining)}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create WeekendSchedule.tsx**

Create `frontend/src/components/WeekendSchedule.tsx`:
```typescript
import type { Session } from "@/lib/types";

const SESSION_LABELS: Record<string, string> = {
  fp1: "FP1",
  fp2: "FP2",
  fp3: "FP3",
  qualifying: "QUALI",
  sprint_qualifying: "SQ",
  sprint: "SPRINT",
  race: "RACE",
};

const STATUS_COLORS: Record<string, string> = {
  live: "text-green-400",
  completed: "text-white/30",
  upcoming: "text-white/70",
};

interface Props {
  sessions: Session[];
}

export default function WeekendSchedule({ sessions }: Props) {
  return (
    <div className="space-y-1">
      {sessions.map((s) => (
        <div
          key={s.type}
          className={`flex items-center justify-between py-1.5 px-2 rounded text-xs ${
            s.status === "live" ? "bg-green-900/30 border border-green-500/30" : "border border-transparent"
          }`}
        >
          <div className="flex items-center gap-2">
            {s.status === "live" && (
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            )}
            {s.status !== "live" && <span className="w-1.5 h-1.5" />}
            <span className={`font-mono font-bold ${STATUS_COLORS[s.status]}`}>
              {SESSION_LABELS[s.type] ?? s.type.toUpperCase()}
            </span>
          </div>
          <span className={STATUS_COLORS[s.status]}>
            {new Date(s.start_time).toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              timeZoneName: "short",
            })}
          </span>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/CountdownTimer.tsx frontend/src/components/WeekendSchedule.tsx
git commit -m "feat(frontend): add CountdownTimer and WeekendSchedule components"
```

---

## Task 10: SessionPanel and PredictionsPanel components

**Files:**
- Create: `frontend/src/components/SessionPanel.tsx`
- Create: `frontend/src/components/PredictionsPanel.tsx`

- [ ] **Step 1: Create SessionPanel.tsx**

Create `frontend/src/components/SessionPanel.tsx`:
```typescript
import type { SessionState, Session, Race } from "@/lib/types";
import WeekendSchedule from "./WeekendSchedule";

const SESSION_DISPLAY: Record<string, string> = {
  fp1: "FREE PRACTICE 1",
  fp2: "FREE PRACTICE 2",
  fp3: "FREE PRACTICE 3",
  qualifying: "QUALIFYING",
  sprint_qualifying: "SPRINT QUALIFYING",
  sprint: "SPRINT",
  race: "RACE",
};

interface Props {
  race: Race | null;
  sessions: Session[];
  sessionState: SessionState | null;
  isLive: boolean;
  isConnected: boolean;
}

export default function SessionPanel({ race, sessions, sessionState, isLive, isConnected }: Props) {
  return (
    <aside className="flex flex-col h-full p-4 gap-4 overflow-y-auto border-r border-white/10">
      {/* Race name */}
      <div>
        <div className="text-white/40 text-xs uppercase tracking-widest mb-1">Round {race?.round ?? "—"}</div>
        <div className="text-white font-bold text-sm leading-tight">{race?.name ?? "No active race"}</div>
        <div className="text-white/50 text-xs mt-0.5">{race?.location}</div>
      </div>

      {/* Connection / live badge */}
      <div className="flex items-center gap-2">
        <span
          className={`w-2 h-2 rounded-full ${
            isLive ? "bg-green-400 animate-pulse" : isConnected ? "bg-yellow-400" : "bg-red-500"
          }`}
        />
        <span className="text-xs text-white/60">
          {isLive
            ? sessionState
              ? SESSION_DISPLAY[sessionState.type] ?? sessionState.type.toUpperCase()
              : "LIVE"
            : isConnected
            ? "CONNECTED · NO SESSION"
            : "CONNECTING…"}
        </span>
      </div>

      {/* Live session details */}
      {isLive && sessionState && (
        <div className="space-y-2">
          {sessionState.total_laps > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-white/50">Lap</span>
              <span className="text-white font-mono">
                {sessionState.lap} / {sessionState.total_laps}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Weekend schedule */}
      <div>
        <div className="text-white/40 text-xs uppercase tracking-widest mb-2">Weekend</div>
        <WeekendSchedule sessions={sessions} />
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Create PredictionsPanel.tsx**

Create `frontend/src/components/PredictionsPanel.tsx`:
```typescript
"use client";
import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { fetchJSON } from "@/lib/api";
import { getTeamColor } from "@/lib/teamColors";
import type { PredictionsResponse, Prediction } from "@/lib/types";

const POLL_MS = 15_000;

export default function PredictionsPanel() {
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [stale, setStale] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchJSON<PredictionsResponse>("/api/predictions");
      setPredictions(res.predictions ?? []);
      setStale(false);
    } catch {
      setStale(true);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  return (
    <aside className="flex flex-col h-full p-4 gap-3 overflow-y-auto border-l border-white/10">
      <div className="flex items-center justify-between">
        <div className="text-white/40 text-xs uppercase tracking-widest">Win Probability</div>
        {stale && <span className="text-yellow-400 text-xs">Stale</span>}
      </div>
      <div className="space-y-1">
        <AnimatePresence>
          {predictions.map((p, i) => (
            <motion.div
              key={p.driver_id}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 py-1.5 rounded hover:bg-white/5 transition-colors"
            >
              <span className="text-white/30 text-xs w-4 text-right shrink-0">{i + 1}</span>
              <div
                className="w-1 h-6 rounded-full shrink-0"
                style={{ backgroundColor: getTeamColor(p.constructor_id) }}
              />
              <span className="text-white text-xs font-mono font-bold flex-1">{p.driver_code}</span>
              <span className="text-white/60 text-xs font-mono">
                {(p.win_probability * 100).toFixed(1)}%
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
        {predictions.length === 0 && (
          <div className="text-white/30 text-xs text-center py-4">No predictions available</div>
        )}
      </div>
    </aside>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/SessionPanel.tsx frontend/src/components/PredictionsPanel.tsx
git commit -m "feat(frontend): add SessionPanel and PredictionsPanel components"
```

---

## Task 11: globals.css, layout.tsx, and page.tsx — wire the dock

**Files:**
- Replace: `frontend/src/app/globals.css`
- Replace: `frontend/src/app/layout.tsx`
- Replace: `frontend/src/app/page.tsx`
- Delete: old components no longer referenced

- [ ] **Step 1: Delete old components**

```bash
rm frontend/src/components/PredictionCard.tsx \
   frontend/src/components/MetricsPanel.tsx \
   frontend/src/components/RaceCard.tsx \
   frontend/src/components/LiveIndicator.tsx \
   frontend/src/components/Header.tsx
rm -rf frontend/src/app/calendar frontend/src/app/stats
```

- [ ] **Step 2: Replace globals.css**

Replace `frontend/src/app/globals.css` with:
```css
@import "tailwindcss";

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body {
  height: 100%;
  overflow: hidden;
  background: #0a0a0a;
  color: #ffffff;
  font-family: var(--font-inter), system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}

::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 2px; }
```

- [ ] **Step 3: Replace layout.tsx**

Replace `frontend/src/app/layout.tsx` with:
```typescript
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "F1 Dock 2026",
  description: "Real-time F1 weekend tracker",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} h-screen overflow-hidden bg-[#0a0a0a]`}>
        {children}
      </body>
    </html>
  );
}
```

- [ ] **Step 4: Replace page.tsx with the full dock**

Replace `frontend/src/app/page.tsx` with:
```typescript
"use client";
import { useEffect, useState, useCallback } from "react";
import { fetchJSON } from "@/lib/api";
import { useLiveStream } from "@/hooks/useLiveStream";
import { useWeekend } from "@/hooks/useWeekend";
import TrackMap from "@/components/TrackMap";
import SessionPanel from "@/components/SessionPanel";
import PredictionsPanel from "@/components/PredictionsPanel";
import CountdownTimer from "@/components/CountdownTimer";
import type { Driver, LivePositionsResponse, CarPosition } from "@/lib/types";

export default function DockPage() {
  const { positions: ssePositions, sessionState, isLive, isConnected } = useLiveStream();
  const { race, sessions, nextSession } = useWeekend();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  // Seed initial positions from REST before SSE fills in
  const [seedPositions, setSeedPositions] = useState<Map<number, CarPosition>>(new Map());

  // Merge: SSE positions take priority over seed
  const positions: Map<number, CarPosition> = ssePositions.size > 0 ? ssePositions : seedPositions;

  useEffect(() => {
    fetchJSON<{ drivers: Driver[] }>("/api/drivers")
      .then((r) => setDrivers(r.drivers))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchJSON<LivePositionsResponse>("/api/live/positions")
      .then((r) => {
        const m = new Map<number, CarPosition>();
        r.positions.forEach((p) => m.set(p.driver_number, p));
        setSeedPositions(m);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0a0a0a]">
      {/* Left panel */}
      <div className="w-[20%] min-w-[200px] max-w-[280px] h-full shrink-0">
        <SessionPanel
          race={race}
          sessions={sessions}
          sessionState={sessionState}
          isLive={isLive}
          isConnected={isConnected}
        />
      </div>

      {/* Center: track map */}
      <div className="flex-1 relative h-full overflow-hidden">
        {/* Header bar */}
        <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 py-2 bg-gradient-to-b from-black/60 to-transparent pointer-events-none">
          <div className="text-white/80 text-sm font-semibold">
            {race ? `${race.name} · Round ${race.round}` : "F1 Dock 2026"}
          </div>
          <div className="flex items-center gap-2">
            {isLive && (
              <span className="text-xs bg-red-600 text-white px-2 py-0.5 rounded-full font-bold animate-pulse">
                LIVE
              </span>
            )}
            {!isConnected && (
              <span className="text-xs text-yellow-400/70">Reconnecting…</span>
            )}
          </div>
        </div>

        <TrackMap
          circuitId={race?.circuit_id}
          positions={positions}
          drivers={drivers}
          predictions={[]}
          isLive={isLive}
        />

        {/* Countdown overlay when no session is live */}
        {!isLive && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <CountdownTimer nextSession={nextSession} />
          </div>
        )}
      </div>

      {/* Right panel */}
      <div className="w-[20%] min-w-[200px] max-w-[280px] h-full shrink-0">
        <PredictionsPanel />
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Wire predictions into TrackMap (page.tsx update)**

The `DockPage` needs to pass predictions to `TrackMap` for the dot tooltips. Add a predictions state and fetch:

In `page.tsx`, add after the `seedPositions` state:
```typescript
  const [predictions, setPredictions] = useState<import("@/lib/types").Prediction[]>([]);

  const loadPredictions = useCallback(async () => {
    try {
      const r = await fetchJSON<import("@/lib/types").PredictionsResponse>("/api/predictions");
      setPredictions(r.predictions ?? []);
    } catch {}
  }, []);

  useEffect(() => {
    loadPredictions();
    const id = setInterval(loadPredictions, 15_000);
    return () => clearInterval(id);
  }, [loadPredictions]);
```

And update the `<TrackMap>` call to pass predictions:
```typescript
          predictions={predictions}
```

- [ ] **Step 6: Start the dev server and verify visually**

```bash
# Terminal 1 — backend
cd backend && uvicorn main:app --reload --port 8000

# Terminal 2 — frontend
cd frontend && npm run dev
```

Open http://localhost:3000. Expected:
- Three-column dark dock visible
- Left panel shows race name, connection status, weekend schedule
- Center shows track outline (if track path exists for current circuit) or "Track data unavailable"
- Right panel shows predictions list
- When not live: countdown timer overlaid on track center
- No console errors

- [ ] **Step 7: Run ESLint to catch type issues**

```bash
cd frontend && npm run lint
```

Fix any errors before committing.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/
git commit -m "feat(frontend): complete dock rewrite — TrackMap, SessionPanel, PredictionsPanel, SSE live stream"
```

---

## Self-Review Notes

- All 4 spec sections covered: architecture (Tasks 1–3), layout/components (Tasks 7–10), data flow (Tasks 5–6), rewrite scope (Task 11)
- Track path generation (Task 2) produces the JSON files that Tasks 3 and 8 depend on — must run before first deploy
- `/api/live/stream` requires `Request` import in main.py — included in Task 3 Step 3
- `bounds` normalization is consistent between generate_track_paths.py, /api/live/positions, and /api/live/stream
- Frontend has no Jest setup — visual verification via dev server is the test strategy
- MOCK_PREDICTIONS import from old api.ts is gone — PredictionsPanel gracefully shows empty state on API failure
