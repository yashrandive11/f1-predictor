"""OpenF1 API client for live session data polling."""
import asyncio
import httpx
from datetime import datetime, timezone
from typing import Any

BASE = "https://api.openf1.org/v1"
TIMEOUT = 10.0


async def _get(path: str, params: dict = None) -> Any:
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        r = await client.get(f"{BASE}{path}", params=params or {})
        r.raise_for_status()
        return r.json()


async def get_latest_session() -> dict | None:
    try:
        data = await _get("/sessions", {"year": datetime.now().year})
        if not data:
            return None
        now = datetime.now(timezone.utc)
        active = [s for s in data if s.get("date_end") and
                  datetime.fromisoformat(s["date_end"].replace("Z","+00:00")) > now]
        if active:
            return active[-1]
        return data[-1] if data else None
    except Exception:
        return None


async def get_qualifying_results(session_key: int) -> list:
    try:
        laps = await _get("/laps", {"session_key": session_key})
        drivers = {}
        for lap in laps:
            d = lap.get("driver_number")
            t = lap.get("lap_duration")
            if d and t and (d not in drivers or t < drivers[d]):
                drivers[d] = t
        sorted_drivers = sorted(drivers.items(), key=lambda x: x[1])
        return [{"driver_number": d, "best_lap": t, "position": i+1}
                for i, (d, t) in enumerate(sorted_drivers)]
    except Exception:
        return []


async def get_race_positions(session_key: int) -> list:
    try:
        data = await _get("/position", {"session_key": session_key})
        latest = {}
        for entry in data:
            d = entry.get("driver_number")
            if d:
                latest[d] = entry
        return list(latest.values())
    except Exception:
        return []


async def is_session_live(session_key: int) -> bool:
    try:
        data = await _get("/sessions", {"session_key": session_key})
        if not data:
            return False
        s = data[0]
        now = datetime.now(timezone.utc)
        start = datetime.fromisoformat(s["date_start"].replace("Z","+00:00"))
        end = datetime.fromisoformat(s["date_end"].replace("Z","+00:00"))
        return start <= now <= end
    except Exception:
        return False


async def get_car_positions(session_key: int) -> list:
    """Fetch latest location for all drivers; returns one entry per driver (most recent by date)."""
    try:
        data = await _get("/location", {"session_key": session_key})
        sorted_data = sorted(data, key=lambda e: e.get("date", ""))
        latest: dict[int, dict] = {}
        for entry in sorted_data:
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
