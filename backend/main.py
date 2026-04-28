"""FastAPI backend for F1 Predictor."""
import asyncio
import json
import logging
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import FastAPI, HTTPException, BackgroundTasks, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from config import ALLOWED_ORIGINS, MODEL_DIR, TRACK_PATHS_DIR
from calendar_2026 import CALENDAR_2026, GRID_2026
from state_manager import (
    get_state, save_state, get_completed_races,
    build_race_entries, get_current_race, advance_to_next_race,
)
from predictor import F1Predictor
from scheduler import start_scheduler, stop_scheduler, get_status as sched_status

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
log = logging.getLogger("f1.api")


def _bootstrap():
    """Auto-train model on first start if no model.pkl is found (e.g. fresh Railway deploy)."""
    if not F1Predictor().is_trained():
        log.info("No trained model found — running bootstrap training from synthetic data...")
        try:
            from seed_data import build_synthetic_dataset
            records = build_synthetic_dataset([2020, 2021, 2022, 2023, 2024])
            metrics = F1Predictor().train(records)
            log.info("Bootstrap training complete: %s", metrics)
        except Exception as e:
            log.warning("Bootstrap training failed (non-fatal): %s", e)


@asynccontextmanager
async def lifespan(app: FastAPI):
    _bootstrap()
    start_scheduler()
    yield
    stop_scheduler()


app = FastAPI(title="F1 Predictor API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _predictor() -> F1Predictor:
    if not F1Predictor().is_trained():
        raise HTTPException(503, "Model not trained yet. POST /api/model/train first.")
    return F1Predictor.load()


# ---- Health ----
@app.get("/api/health")
def health():
    trained = F1Predictor().is_trained()
    metrics = {}
    mf = MODEL_DIR / "metrics.json"
    if mf.exists():
        metrics = json.loads(mf.read_text())
    return {"status": "ok", "model_trained": trained, "metrics": metrics, "ts": datetime.utcnow().isoformat()}


# ---- Predictions ----
@app.get("/api/predictions")
def get_predictions():
    state = get_state()
    race = get_current_race()
    preds = state.get("predictions", [])
    if not preds and race:
        if F1Predictor().is_trained():
            entries = build_race_entries(race["circuit_id"])
            preds = _predictor().predict(entries)
            state["predictions"] = preds
            save_state(state)
    return {
        "race": race,
        "phase": state.get("phase", "pre_season"),
        "predictions": preds,
        "qualifying_results": state.get("qualifying_results", []),
        "live_session": state.get("live_session"),
        "last_updated": state.get("last_updated"),
    }


@app.get("/api/predictions/{round_number}")
def get_race_predictions(round_number: int):
    race = next((r for r in CALENDAR_2026 if r["round"] == round_number), None)
    if not race:
        raise HTTPException(404, f"Round {round_number} not found")
    if F1Predictor().is_trained():
        entries = build_race_entries(race["circuit_id"])
        preds = _predictor().predict(entries)
    else:
        preds = []
    return {"race": race, "predictions": preds}


# ---- Calendar ----
@app.get("/api/calendar")
def get_calendar():
    state = get_state()
    completed = {r["round"] for r in get_completed_races()}
    races = []
    for r in CALENDAR_2026:
        races.append({**r, "status": "completed" if r["round"] in completed
                      else "current" if r["round"] == state.get("current_round") else "upcoming"})
    return {"season": 2026, "races": races, "current_round": state.get("current_round", 1)}


# ---- Drivers ----
@app.get("/api/drivers")
def get_drivers():
    return {"drivers": GRID_2026}


# ---- Model ----
class TrainRequest(BaseModel):
    years: list[int] = [2020, 2021, 2022, 2023, 2024]


@app.post("/api/model/train")
def train_model(req: TrainRequest, bg: BackgroundTasks):
    def _train():
        from seed_data import build_synthetic_dataset
        records = build_synthetic_dataset(req.years)
        completed = get_completed_races()
        p = F1Predictor()
        m = p.train(records + completed)
        log.info("Training complete: %s", m)
    bg.add_task(_train)
    return {"status": "training_started", "years": req.years}


@app.get("/api/model/metrics")
def model_metrics():
    mf = MODEL_DIR / "metrics.json"
    if not mf.exists():
        raise HTTPException(404, "No metrics found. Train the model first.")
    return json.loads(mf.read_text())


# ---- Qualifying (manual update) ----
class QualifyingUpdate(BaseModel):
    results: list[dict]


@app.post("/api/qualifying/update")
def update_qualifying(update: QualifyingUpdate):
    state = get_state()
    race = get_current_race()
    if not race:
        raise HTTPException(404, "No current race found")
    state["qualifying_results"] = update.results
    state["phase"] = "qualifying"
    if F1Predictor().is_trained():
        entries = build_race_entries(race["circuit_id"], update.results)
        preds = _predictor().predict(entries)
        state["predictions"] = preds
    state["last_updated"] = datetime.utcnow().isoformat()
    save_state(state)
    return {"status": "updated", "predictions": state.get("predictions", [])}


# ---- Race result ingestion ----
class RaceResultPayload(BaseModel):
    round: int
    results: list[dict]


@app.post("/api/race/result")
def submit_race_result(payload: RaceResultPayload):
    from state_manager import add_completed_race
    race = next((r for r in CALENDAR_2026 if r["round"] == payload.round), None)
    if not race:
        raise HTTPException(404, f"Round {payload.round} not found")
    add_completed_race({"round": payload.round, "circuit_id": race["circuit_id"],
                        "results": payload.results, "ts": datetime.utcnow().isoformat()})
    state = get_state()
    state["phase"] = "post_race"
    save_state(state)
    return {"status": "result_saved", "round": payload.round}


# ---- Calendar advance ----
@app.post("/api/calendar/advance")
def advance_calendar():
    advanced = advance_to_next_race()
    return {"advanced": advanced, "current_round": get_state().get("current_round")}


# ---- Scheduler ----
@app.get("/api/scheduler/status")
def scheduler_status():
    return sched_status()


@app.post("/api/scheduler/force_poll")
async def force_poll():
    from scheduler import _poll_openf1
    await _poll_openf1()
    return {"status": "polled", **sched_status()}


# ---- Stats / Standings ----
@app.get("/api/stats/drivers")
def driver_stats():
    completed = get_completed_races()
    stats: dict[str, Any] = {}
    for race in completed:
        for r in race.get("results", []):
            d = r.get("driver_id")
            if not d:
                continue
            if d not in stats:
                stats[d] = {"driver_id": d, "wins": 0, "podiums": 0, "points": 0, "races": 0}
            pos = r.get("position", 99)
            pts = [25,18,15,12,10,8,6,4,2,1]+[0]*10
            stats[d]["points"] += pts[pos-1] if pos <= 10 else 0
            stats[d]["wins"] += 1 if pos == 1 else 0
            stats[d]["podiums"] += 1 if pos <= 3 else 0
            stats[d]["races"] += 1
    return {"standings": sorted(stats.values(), key=lambda x: x["points"], reverse=True)}


@app.get("/api/stats/race-results")
def race_results():
    completed = get_completed_races()
    enriched = []
    for race in completed:
        cal_race = next((r for r in CALENDAR_2026 if r["round"] == race.get("round")), None)
        enriched.append({
            **race,
            "name": cal_race["name"] if cal_race else f"Round {race.get('round')}",
            "date": cal_race["date"] if cal_race else None,
        })
    return {"results": enriched}


@app.get("/api/stats/circuit-records")
def circuit_records_endpoint():
    from circuit_records import CIRCUIT_RECORDS
    return {"records": CIRCUIT_RECORDS}


# ---- Tracks ----
@app.get("/api/tracks/{circuit_id}")
def get_track_path(circuit_id: str):
    path = TRACK_PATHS_DIR / f"{circuit_id}.json"
    if not path.exists():
        raise HTTPException(404, f"Track path not found for circuit: {circuit_id}")
    return json.loads(path.read_text())


# ---- Live positions snapshot ----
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

    return {
        "positions": positions,
        "is_live": is_live,
        "session_type": session_type,
        "session_key": live_session.get("key") if live_session else None,
    }


# ---- Weekend schedule ----
def _derive_weekend_sessions(race: dict, state: dict) -> list[dict]:
    race_dt = datetime.fromisoformat(race["date"]).replace(hour=13, minute=0, tzinfo=timezone.utc)
    now = datetime.now(timezone.utc)

    def status(dt: datetime) -> str:
        if dt > now:
            return "upcoming"
        if (now - dt).total_seconds() < 7200:
            return "live"
        return "completed"

    sessions = [
        {"type": "fp1",        "name": "Free Practice 1", "start_time": (race_dt - timedelta(days=2, hours=3, minutes=30)).isoformat()},
        {"type": "fp2",        "name": "Free Practice 2", "start_time": (race_dt - timedelta(days=2)).isoformat()},
        {"type": "fp3",        "name": "Free Practice 3", "start_time": (race_dt - timedelta(days=1, hours=0, minutes=30)).isoformat()},
        {"type": "qualifying", "name": "Qualifying",      "start_time": (race_dt - timedelta(hours=-3, days=1)).isoformat()},
        {"type": "race",       "name": "Race",            "start_time": race_dt.isoformat()},
    ]
    _STYPE_MAP = {
        "practice 1": "fp1", "practice 2": "fp2", "practice 3": "fp3",
        "sprint qualifying": "sprint_qualifying", "qualifying": "qualifying",
        "sprint": "sprint", "race": "race",
    }
    live_stype = (state.get("live_session") or {}).get("type", "")
    normalized_stype = _STYPE_MAP.get(live_stype.lower(), live_stype.lower())
    for s in sessions:
        dt = datetime.fromisoformat(s["start_time"])
        if normalized_stype and normalized_stype == s["type"]:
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
        cached_bounds: dict = {}
        while True:
            if await request.is_disconnected():
                break
            state = get_state()
            live_session = state.get("live_session")
            if live_session and live_session.get("live"):
                from openf1_client import get_car_positions
                session_key = live_session["key"]
                race = get_current_race()
                raw = await get_car_positions(session_key)
                if raw and race:
                    circuit_id = race["circuit_id"]
                    if circuit_id not in cached_bounds:
                        track_file = TRACK_PATHS_DIR / f"{circuit_id}.json"
                        if track_file.exists():
                            cached_bounds[circuit_id] = json.loads(track_file.read_text()).get("bounds", {})
                    bounds = cached_bounds.get(circuit_id, {})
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
                await asyncio.sleep(0.5)
            else:
                yield f"event: heartbeat\ndata: {json.dumps({'ts': datetime.utcnow().isoformat()})}\n\n"
                await asyncio.sleep(30)

    return StreamingResponse(
        generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no", "Connection": "keep-alive"},
    )
