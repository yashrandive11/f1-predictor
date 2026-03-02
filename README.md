# F1 Predictor 2026

Machine learning powered Formula 1 race winner predictions — pre-season outlooks, live qualifying updates, and real-time race weekend polling via OpenF1.

**Stack:** Python FastAPI + Next.js 14 + XGBoost ensemble
**Hosting:** Railway (backend) + Vercel (frontend) — fully autonomous after deploy

---

## Local Development

```bash
# Clone and start everything
git clone https://github.com/YOUR_USERNAME/f1-predictor.git
cd f1-predictor
./start.sh          # starts backend on :8000 and frontend on :3000
```

Or run separately:
```bash
# Backend (in one terminal)
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend (in another terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:3000

---

## Deploying to the Internet

### Step 1 — Push to GitHub

1. Create a new repo at https://github.com/new (name: `f1-predictor`, public or private)
2. Push:
```bash
git remote add origin https://github.com/YOUR_USERNAME/f1-predictor.git
git push -u origin main
```

---

### Step 2 — Deploy Backend on Railway

Railway runs the FastAPI server with persistent storage so the model survives restarts.

1. Go to https://railway.app and sign up / log in
2. Click **New Project → Deploy from GitHub repo**
3. Select your `f1-predictor` repo
4. Railway auto-detects the `railway.toml` — it will build from `backend/Dockerfile`

**Add a Persistent Volume** (keeps model + race data across deploys):
- In your Railway project, click **+ New → Volume**
- Mount path: `/data`
- Attach it to your backend service

**Set Environment Variables** in the Railway service settings:

| Variable | Value |
|---|---|
| `F1_DATA_DIR` | `/data` |
| `ALLOWED_ORIGINS` | `https://your-app.vercel.app` (set after Vercel deploy) |
| `POLL_INTERVAL_SECONDS` | `60` |
| `RETRAIN_EVERY_N_RACES` | `3` |
| `F1_SEASON` | `2026` |

5. Click **Deploy** — Railway builds the Docker image and starts the server
6. On first start, the app **auto-trains** the model from synthetic 2020-2024 data (takes ~60s)
7. Note your Railway URL: `https://your-app.railway.app`
8. Test it: `curl https://your-app.railway.app/api/health`

---

### Step 3 — Deploy Frontend on Vercel

1. Go to https://vercel.com and sign up / log in
2. Click **Add New Project → Import Git Repository**
3. Select your `f1-predictor` repo
4. Set **Root Directory** to `frontend`
5. Under **Environment Variables**, add:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://your-app.railway.app` |

6. Click **Deploy** — Vercel builds and deploys the Next.js frontend
7. Note your Vercel URL: `https://your-app.vercel.app`

---

### Step 4 — Connect Frontend → Backend CORS

Go back to Railway and update the `ALLOWED_ORIGINS` env var to your Vercel URL:
```
ALLOWED_ORIGINS=https://your-app.vercel.app
```
Railway will auto-redeploy.

---

### That's it! 🏎️

Your app is live. It will:
- **Automatically update** predictions every 60s during race weekends (via OpenF1)
- **Advance the calendar** daily at 03:00 UTC after each race
- **Retrain the model** every 3 completed races with real results
- **Survive restarts** — all data persists on the Railway volume

---

## Model Performance

| Metric | Value |
|--------|-------|
| Winner Accuracy (5-fold CV) | 62% (vs 5% random) |
| Podium Hit Rate | 99% |
| ROC AUC | 0.96 |
| Brier Score | 0.028 |
| Training samples | 2,140 (2020-2024) |

Note: 62% is pre-qualifying accuracy. After qualifying data is loaded, accuracy improves significantly as grid position is the strongest predictor.

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check + model metrics |
| GET | `/api/predictions` | Current race win probabilities |
| GET | `/api/predictions/{round}` | Predictions for any round |
| GET | `/api/calendar` | Full 2026 season calendar |
| GET | `/api/drivers` | 2026 grid + teams |
| GET | `/api/stats/drivers` | Championship standings |
| POST | `/api/model/train` | Trigger model retrain |
| POST | `/api/qualifying/update` | Push qualifying results |
| POST | `/api/race/result` | Submit race result |
| POST | `/api/calendar/advance` | Advance to next round |
| GET | `/api/scheduler/status` | Poller status |
| POST | `/api/scheduler/force_poll` | Force OpenF1 poll now |

Interactive docs: `https://your-app.railway.app/docs`
