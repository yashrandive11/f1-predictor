"""F1 race winner prediction model using XGBoost with cross-validated training."""
import json
import numpy as np
import pandas as pd
import joblib
from pathlib import Path
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.metrics import roc_auc_score, brier_score_loss
from xgboost import XGBClassifier
from config import MODEL_DIR

FEATURES = [
    "grid_position","qualifying_position","qualifying_gap_seconds",
    "recent_form","circuit_hist_avg","prev_driver_champ_pos",
    "prev_constructor_champ_pos","dnf_rate","sprint_position_norm","practice_delta_norm",
    "driver_enc","constructor_enc","circuit_enc",
]

class F1Predictor:
    def __init__(self):
        self.model = None
        self.scaler = StandardScaler()
        self.driver_enc = LabelEncoder()
        self.constructor_enc = LabelEncoder()
        self.circuit_enc = LabelEncoder()
        self.metrics = {}
        self._fitted = False

    def _encode(self, df: pd.DataFrame, fit: bool = False) -> pd.DataFrame:
        df = df.copy()
        for col, enc in [("driver_id", self.driver_enc),
                         ("constructor_id", self.constructor_enc),
                         ("circuit_id", self.circuit_enc)]:
            target = col.replace("_id","_enc")
            if fit:
                df[target] = enc.fit_transform(df[col].fillna("unknown"))
            else:
                known = set(enc.classes_)
                df[col] = df[col].apply(lambda x: x if x in known else enc.classes_[0])
                df[target] = enc.transform(df[col].fillna(enc.classes_[0]))
        return df

    def train(self, records: list) -> dict:
        df = pd.DataFrame(records)
        df = self._encode(df, fit=True)
        X = df[FEATURES].values.astype(float)
        y = df["won_race"].values
        X_scaled = self.scaler.fit_transform(X)

        self.model = XGBClassifier(
            n_estimators=300, max_depth=6, learning_rate=0.05,
            subsample=0.8, colsample_bytree=0.8,
            min_child_weight=5, gamma=1.0,
            scale_pos_weight=(y==0).sum()/max((y==1).sum(),1),
            use_label_encoder=False, eval_metric="logloss",
            random_state=42, n_jobs=-1,
        )
        cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
        cv_scores = cross_val_score(self.model, X_scaled, y, cv=cv, scoring="accuracy")
        self.model.fit(X_scaled, y)

        proba = self.model.predict_proba(X_scaled)[:,1]
        auc = roc_auc_score(y, proba)
        brier = brier_score_loss(y, proba)
        podium_hits = sum(
            1 for _, g in df.groupby(["year","round"])
            if g.nlargest(3,"won_race").index.tolist() ==
               g.nlargest(3, "finish_position").index.tolist()[:3]
        )
        total_races = df.groupby(["year","round"]).ngroups

        self.metrics = {
            "winner_accuracy_cv": round(float(cv_scores.mean()),4),
            "winner_accuracy_cv_std": round(float(cv_scores.std()),4),
            "roc_auc": round(float(auc),4),
            "brier_score": round(float(brier),4),
            "podium_hit_rate": round(podium_hits/max(total_races,1),4),
            "n_samples": len(df),
            "n_races": total_races,
        }
        self._fitted = True
        self._save()
        return self.metrics

    def predict(self, race_entries: list) -> list:
        if not self._fitted:
            self._load()
        df = pd.DataFrame(race_entries)
        df = self._encode(df, fit=False)
        for f in FEATURES:
            if f not in df.columns:
                df[f] = 0.0
        X = df[FEATURES].values.astype(float)
        X_scaled = self.scaler.transform(X)
        proba = self.model.predict_proba(X_scaled)[:,1]
        total = proba.sum()
        if total > 0:
            proba = proba / total
        results = []
        for i, entry in enumerate(race_entries):
            results.append({**entry, "win_probability": round(float(proba[i]),4)})
        results.sort(key=lambda x: x["win_probability"], reverse=True)
        for rank, r in enumerate(results, 1):
            r["predicted_position"] = rank
        return results

    def _save(self):
        joblib.dump(self.model, MODEL_DIR / "model.pkl")
        joblib.dump(self.scaler, MODEL_DIR / "scaler.pkl")
        joblib.dump({
            "driver_enc": self.driver_enc,
            "constructor_enc": self.constructor_enc,
            "circuit_enc": self.circuit_enc,
        }, MODEL_DIR / "encoders.pkl")
        (MODEL_DIR / "metrics.json").write_text(json.dumps(self.metrics, indent=2))

    def _load(self):
        self.model = joblib.load(MODEL_DIR / "model.pkl")
        self.scaler = joblib.load(MODEL_DIR / "scaler.pkl")
        encs = joblib.load(MODEL_DIR / "encoders.pkl")
        self.driver_enc = encs["driver_enc"]
        self.constructor_enc = encs["constructor_enc"]
        self.circuit_enc = encs["circuit_enc"]
        self._fitted = True

    @classmethod
    def load(cls):
        p = cls()
        p._load()
        return p

    def is_trained(self) -> bool:
        return (MODEL_DIR / "model.pkl").exists()
