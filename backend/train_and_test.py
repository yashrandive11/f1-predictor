"""Standalone script: train model + run backtests + print report."""
import json
from seed_data import build_synthetic_dataset, GRIDS, DRIVER_PACE, SEASON_ROUNDS, CIRCUITS
from predictor import F1Predictor


def backtest(predictor: F1Predictor, test_year: int) -> dict:
    from seed_data import generate_qualifying_order, generate_race_result
    import numpy as np
    import random
    np.random.seed(99)
    random.seed(99)
    grid = GRIDS.get(test_year, GRIDS[2024])
    pace = DRIVER_PACE.get(test_year, DRIVER_PACE[2024])
    n_rounds = SEASON_ROUNDS.get(test_year, 22)
    circuits = (CIRCUITS * 3)[:n_rounds]
    correct = 0
    for circuit_id in circuits:
        quali = generate_qualifying_order(grid, pace, circuit_id)
        actual = generate_race_result(quali, pace, circuit_id)
        entries = []
        for i, d in enumerate(grid):
            from seed_data import CONSTRUCTOR_IDS
            entries.append({
                "driver_id": d, "driver_code": d[:3].upper(),
                "constructor_id": CONSTRUCTOR_IDS.get(d,"unknown"),
                "circuit_id": circuit_id,
                "grid_position": i+1, "qualifying_position": i+1,
                "qualifying_gap_seconds": i*0.22,
                "recent_form": 8.0, "circuit_hist_avg": 8.0,
                "prev_driver_champ_pos": 10, "prev_constructor_champ_pos": 5,
                "dnf_rate": 0.07, "sprint_position_norm": 0.5, "practice_delta_norm": i*0.03,
            })
        preds = predictor.predict(entries)
        predicted_winner = preds[0]["driver_id"]
        actual_winner = actual[0] if actual else ""
        if predicted_winner == actual_winner:
            correct += 1
    return {"year": test_year, "correct": correct, "total": n_rounds,
            "accuracy": round(correct/n_rounds, 3)}


def main():
    print("Building synthetic dataset (2020-2024)...")
    records = build_synthetic_dataset([2020, 2021, 2022, 2023, 2024])
    print(f"  {len(records)} records loaded")
    print("\nTraining model...")
    p = F1Predictor()
    metrics = p.train(records)
    print("\n--- Training Metrics ---")
    for k, v in metrics.items():
        print(f"  {k}: {v}")
    print("\n--- Backtesting ---")
    for year in [2022, 2023, 2024]:
        result = backtest(p, year)
        print(f"  {year}: {result['correct']}/{result['total']} = {result['accuracy']*100:.1f}%")
    print("\nModel artifacts saved to model_artifacts/")


if __name__ == "__main__":
    main()
