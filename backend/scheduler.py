"""Background scheduler: live session polling + calendar auto-advance + incremental retrain."""
import asyncio
import logging
from datetime import datetime, timezone
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from apscheduler.triggers.cron import CronTrigger
from config import POLL_INTERVAL_SECONDS, RETRAIN_EVERY_N_RACES

log = logging.getLogger("f1.scheduler")
_scheduler: AsyncIOScheduler | None = None
_status = {"polls": 0, "last_poll": None, "live": False, "session_key": None, "errors": 0}


async def _poll_openf1():
    from openf1_client import get_latest_session, get_qualifying_results, is_session_live
    from state_manager import get_state, save_state, build_race_entries, get_current_race
    from predictor import F1Predictor

    _status["polls"] += 1
    _status["last_poll"] = datetime.utcnow().isoformat()
    try:
        session = await get_latest_session()
        if not session:
            _status["live"] = False
            return
        sk = session.get("session_key")
        stype = session.get("session_type","").lower()
        live = await is_session_live(sk)
        _status["live"] = live
        _status["session_key"] = sk
        if not live:
            return
        state = get_state()
        race = get_current_race()
        if not race:
            return
        if "qualifying" in stype or "sprint_qualifying" in stype:
            q_results = await get_qualifying_results(sk)
            if q_results:
                state["qualifying_results"] = q_results
                state["phase"] = "qualifying"
                entries = build_race_entries(race["circuit_id"], q_results)
                if F1Predictor().is_trained():
                    pred = F1Predictor.load().predict(entries)
                    state["predictions"] = pred
                state["live_session"] = {"key": sk, "type": stype, "live": True}
                save_state(state)
                log.info("Updated qualifying predictions for %s", race["name"])
        elif "race" in stype:
            state["phase"] = "race"
            state["live_session"] = {"key": sk, "type": "race", "live": True}
            save_state(state)
    except Exception as e:
        _status["errors"] += 1
        log.warning("Poll error: %s", e)


async def _auto_advance_calendar():
    from state_manager import get_state, advance_to_next_race
    from calendar_2026 import CALENDAR_2026
    state = get_state()
    rnd = state.get("current_round", 1)
    race = next((r for r in CALENDAR_2026 if r["round"] == rnd), None)
    if not race:
        return
    race_date = datetime.fromisoformat(race["date"]).replace(tzinfo=timezone.utc)
    now = datetime.now(timezone.utc)
    if now.date() > race_date.date() and state.get("phase") in ("race","post_race"):
        advanced = advance_to_next_race()
        if advanced:
            log.info("Auto-advanced calendar to round %d", rnd + 1)


async def _refresh_predictions():
    from state_manager import get_state, save_state, build_race_entries, get_current_race
    from predictor import F1Predictor
    race = get_current_race()
    if not race or not F1Predictor().is_trained():
        return
    state = get_state()
    if state.get("phase") in ("race", "post_race"):
        return
    q_results = state.get("qualifying_results") or None
    entries = build_race_entries(race["circuit_id"], q_results)
    pred = F1Predictor.load().predict(entries)
    state["predictions"] = pred
    state["last_updated"] = datetime.utcnow().isoformat()
    save_state(state)
    log.info("Daily prediction refresh for %s", race["name"])


async def _maybe_retrain():
    from state_manager import get_completed_races
    from predictor import F1Predictor
    from seed_data import build_synthetic_dataset
    completed = get_completed_races()
    if len(completed) > 0 and len(completed) % RETRAIN_EVERY_N_RACES == 0:
        log.info("Triggering incremental retrain after %d completed races", len(completed))
        base = build_synthetic_dataset([2020,2021,2022,2023,2024])
        all_records = base + completed
        p = F1Predictor()
        m = p.train(all_records)
        log.info("Retrain complete: %s", m)


def get_status() -> dict:
    return {**_status, "scheduler_running": _scheduler is not None and _scheduler.running}


def start_scheduler():
    global _scheduler
    if _scheduler and _scheduler.running:
        return
    _scheduler = AsyncIOScheduler(timezone="UTC")
    _scheduler.add_job(_poll_openf1, IntervalTrigger(seconds=POLL_INTERVAL_SECONDS), id="openf1_poll")
    _scheduler.add_job(_auto_advance_calendar, CronTrigger(hour=3, minute=0), id="calendar_advance")
    _scheduler.add_job(_refresh_predictions, CronTrigger(hour=6, minute=0), id="prediction_refresh")
    _scheduler.add_job(_maybe_retrain, CronTrigger(hour=4, minute=0), id="retrain_check")
    _scheduler.start()
    log.info("Scheduler started (poll interval=%ds)", POLL_INTERVAL_SECONDS)


def stop_scheduler():
    global _scheduler
    if _scheduler:
        _scheduler.shutdown(wait=False)
        _scheduler = None
