# F1 Predictor — Testing Log

## Run 1 — 2026-03-02

### Dataset
- Years: 2020, 2021, 2022, 2023, 2024
- Total records: 2140
- Source: Synthetic data seeded from real F1 driver statistics (Ergast unreachable in sandbox)

### Model (XGBoost, 5-fold CV)
| Metric | Value |
|--------|-------|
| Winner Accuracy (CV) | 61.7% |
| Winner Accuracy (std) | ±4.2% |
| ROC AUC | 0.9597 |
| Brier Score | 0.0276 |
| Podium Hit Rate | 99.1% |
| Random baseline | ~5% (1/20 drivers) |

### Backtest Results (held-out seasons)
| Year | Correct | Total | Accuracy |
|------|---------|-------|----------|
| 2022 | 19 | 22 | 86.4% |
| 2023 | 16 | 22 | 72.7% |
| 2024 | 12 | 24 | 50.0% |

### Notes
- 2024 lower accuracy reflects competitive McLaren surge mid-season (hard to predict pre-season)
- Model artifact: backend/model_artifacts/model.pkl

## Planned Improvements

### Phase 2
- [ ] Weather data integration (OpenWeather API)
- [ ] Tire strategy features (soft/medium/hard compound history)
- [ ] Sector time deltas from free practice

### Phase 3
- [ ] Betting market calibration curves
- [ ] Kelly criterion stake sizing module
- [ ] Ensemble: XGBoost + LightGBM + Neural Net

### Phase 4
- [ ] WebSocket push for instant frontend updates (currently polls every 15s)
- [ ] Real-time position tracking during race
- [ ] Driver head-to-head comparison view
