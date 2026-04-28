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

# Maps our circuit_id → OpenF1 circuit_short_name (verified against 2024 season data)
CIRCUIT_MAP = {
    "albert_park": "Melbourne",
    "bahrain": "Sakhir",
    "jeddah": "Jeddah",
    "suzuka": "Suzuka",
    "shanghai": "Shanghai",
    "miami": "Miami",
    "imola": "Imola",
    "monaco": "Monte Carlo",
    "barcelona": "Catalunya",
    "villeneuve": "Montreal",
    "red_bull_ring": "Spielberg",
    "silverstone": "Silverstone",
    "hungaroring": "Hungaroring",
    "spa": "Spa-Francorchamps",
    "zandvoort": "Zandvoort",
    "monza": "Monza",
    "baku": "Baku",
    "marina_bay": "Singapore",
    "cota": "Austin",
    "rodriguez": "Mexico City",
    "interlagos": "Interlagos",
    "las_vegas": "Las Vegas",
    "losail": "Lusail",
    "yas_marina": "Yas Marina Circuit",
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
        sessions = await _get("/sessions", {"year": year - 1, "circuit_short_name": circuit_short_name, "session_type": "Race"})
        return sessions[0]["session_key"] if sessions else None
    except Exception as e:
        print(f"  [WARN] Could not find session for {circuit_short_name}: {e}")
        return None


FALLBACK_DRIVERS = [1, 16, 4, 11, 44, 63, 81, 55]


async def fetch_lap_points(session_key: int) -> list[tuple[float, float]] | None:
    """Fetch location data for one driver; extract median-duration lap."""
    try:
        # /location requires driver_number — try common driver numbers until one works
        driver_locs_raw = []
        best_driver = None
        for dn in FALLBACK_DRIVERS:
            data = await _get("/location", {"session_key": session_key, "driver_number": dn})
            if data and len(data) > 100:
                driver_locs_raw = data
                best_driver = dn
                break
        if not driver_locs_raw or best_driver is None:
            return None
        by_driver: dict[int, list] = {best_driver: driver_locs_raw}
        best_driver = best_driver
        driver_locs = sorted(by_driver[best_driver], key=lambda l: l["date"])

        laps = await _get("/laps", {"session_key": session_key, "driver_number": best_driver})
        if not laps:
            return [(loc["x"], loc["y"]) for loc in driver_locs]

        valid_laps = [l for l in laps if l.get("lap_duration") and l.get("lap_number", 0) > 2]
        if not valid_laps:
            return [(loc["x"], loc["y"]) for loc in driver_locs]

        durations = sorted(l["lap_duration"] for l in valid_laps)
        median_duration = durations[len(durations) // 2]
        target_lap = min(valid_laps, key=lambda l: abs(l["lap_duration"] - median_duration))
        lap_start = target_lap.get("date_start") or target_lap.get("date")
        lap_num = target_lap.get("lap_number")

        next_lap = next((l for l in valid_laps if l.get("lap_number") == lap_num + 1), None)
        lap_end = (next_lap.get("date_start") or next_lap.get("date")) if next_lap else None

        lap_locs = [
            loc for loc in driver_locs
            if lap_start and loc["date"] >= lap_start and (not lap_end or loc["date"] < lap_end)
        ]
        if len(lap_locs) < 50:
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
        await asyncio.sleep(0.5)
    print(f"\nDone: {ok} succeeded, {fail} failed")


if __name__ == "__main__":
    asyncio.run(main())
