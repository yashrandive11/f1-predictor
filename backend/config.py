import os
from pathlib import Path

_BASE = Path(os.environ.get("F1_DATA_DIR", str(Path(__file__).parent)))

DATA_DIR = _BASE / "data"
CURRENT_DIR = DATA_DIR / "current"
HISTORICAL_DIR = DATA_DIR / "historical"
MODEL_DIR = _BASE / "model_artifacts"
TRACK_PATHS_DIR = Path(__file__).parent / "track_paths"
TRACK_PATHS_DIR.mkdir(parents=True, exist_ok=True)
STATE_FILE = CURRENT_DIR / "state.json"
COMPLETED_RACES = CURRENT_DIR / "completed_races.json"

for _d in [CURRENT_DIR, HISTORICAL_DIR, MODEL_DIR]:
    _d.mkdir(parents=True, exist_ok=True)

ALLOWED_ORIGINS = os.environ.get("ALLOWED_ORIGINS", "*").split(",")
POLL_INTERVAL_SECONDS = int(os.environ.get("POLL_INTERVAL_SECONDS", "60"))
RETRAIN_EVERY_N_RACES = int(os.environ.get("RETRAIN_EVERY_N_RACES", "3"))
CURRENT_SEASON = int(os.environ.get("F1_SEASON", "2026"))
