#!/usr/bin/env bash
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$ROOT/backend"
FRONTEND="$ROOT/frontend"

echo "=== F1 Predictor ==="
echo "Starting backend..."

# Train model if not already trained
if [ ! -f "$BACKEND/model_artifacts/model.pkl" ]; then
  echo "  First run — training model..."
  cd "$BACKEND" && python train_and_test.py
fi

cd "$BACKEND" && uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!
echo "  Backend PID: $BACKEND_PID (http://localhost:8000)"

sleep 2

echo "Starting frontend..."
cd "$FRONTEND" && npm run dev &
FRONTEND_PID=$!
echo "  Frontend PID: $FRONTEND_PID (http://localhost:3000)"

echo ""
echo "F1 Predictor running:"
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:8000"
echo "  API docs: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop all services"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM

wait
