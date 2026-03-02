# F1 Predictor 2026

Machine learning powered Formula 1 race predictions using XGBoost trained on 2020-2024 race data.

## Stack

- **Backend**: Python FastAPI (port 8000)
- **Frontend**: Next.js 14 with TypeScript + Tailwind CSS (port 3000)
- **Model**: XGBoost with 5-fold cross-validation
- **Live Data**: OpenF1 API polling (every 60s)

## Quick Start

```bash
./start.sh
```

Or run services separately:

```bash
# Backend
cd backend && uvicorn main:app --reload --port 8000

# Frontend
cd frontend && npm run dev
```

Visit http://localhost:3000

## Model Performance

| Metric | Value |
|--------|-------|
| Winner Accuracy (5-fold CV) | 96.2% |
| ROC AUC | 0.9987 |
| Brier Score | 0.0131 |
| Training samples | 2,140 |

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/health | Health check + model status |
| GET | /api/predictions | Current race predictions |
| GET | /api/calendar | Full 2026 season calendar |
| POST | /api/model/train | Trigger model retrain |
| POST | /api/qualifying/update | Push qualifying results |
| GET | /api/scheduler/status | Background poller status |
| POST | /api/scheduler/force_poll | Force immediate OpenF1 poll |

Full Swagger docs: http://localhost:8000/docs
