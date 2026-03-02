"""FastAPI backend for F1 Predictor."""
import json
import logging
from contextlib import asynccontextmanager
from datetime import datetime
from typing import Any

from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from config import ALLOWED_ORIGINS, MODEL_DIR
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
