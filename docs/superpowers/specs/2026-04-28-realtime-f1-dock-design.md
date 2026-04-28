# Real-Time F1 Manager Dock — Design Spec
**Date:** 2026-04-28  
**Scope:** Full rewrite of the frontend; additive changes to the backend

---

## 1. Goal

Transform the F1 Predictor into a real-time F1 manager dock — a broadcast-style single-page application showing animated driver dots on a live track map, updated via SSE from OpenF1, covering the full race weekend (FP1 through Race).

---

## 2. Architecture Overview

### Backend (FastAPI — additive changes only)

Four additions to the existing backend:

**`generate_track_paths.py`** — one-time CLI script  
Fetches historical OpenF1 `/location` data for each of the 24 circuits. Extracts one clean representative lap of X/Y coordinates, normalizes to 0–1 coordinate space using min/max bounds, simplifies the polyline using Ramer-Douglas-Peucker (~200–400 points per circuit), and saves output to `backend/track_paths/{circuit_id}.json`.

**`GET /api/live/stream`** — SSE endpoint  
During live sessions: polls OpenF1 `/location` at ~2Hz and pushes position and session events for all 20 cars. When no session is live: sends 30s heartbeat events only. Two multiplexed event types on one stream:
```
event: position
data: {"driver_number": 1, "x": 0.42, "y": 0.71, "session_type": "race"}

event: session
data: {"type": "race", "lap": 24, "total_laps": 57, "status": "live"}
```

**`GET /api/live/positions`**  
Snapshot of the latest normalized car positions for all drivers. Used for the initial map render before SSE connects. Returns `{driver_number, x, y, session_type}[]`.

**`GET /api/weekend`**  
Current race weekend's full schedule. Returns session list with type (fp1/fp2/fp3/qualifying/sprint_qualifying/sprint/race), UTC start time, and status (`upcoming | live | completed`).

**`openf1_client.py` additions:**
- `get_car_positions(session_key) -> list[dict]` — fetches `/location` for all drivers in a session
- `get_session_schedule(year, round) -> list[dict]` — fetches `/sessions` filtered to a race weekend

**Existing backend files untouched:**  
`predictor.py`, `state_manager.py`, `calendar_2026.py`, `seed_data.py`, `config.py`, `train_and_test.py`, all existing `/api/predictions`, `/api/calendar`, `/api/drivers`, `/api/health` endpoints.

---

### Frontend (Next.js — full rewrite)

**Deleted:**
- All existing components: `PredictionCard`, `MetricsPanel`, `RaceCard`, `LiveIndicator`, `Header`
- All existing pages: `page.tsx`, `/calendar/page.tsx`, `/stats/page.tsx`
- `lib/api.ts`, `lib/constants.ts`

**New file tree:**
```
src/
  app/
    page.tsx              ← full dock layout (three-column)
    layout.tsx            ← minimal shell (dark bg, font)
    globals.css           ← reset + F1 color tokens
  components/
    TrackMap.tsx          ← SVG track outline + animated driver dots
    DriverDot.tsx         ← individual dot + hover tooltip
    SessionPanel.tsx      ← left panel (session badge, laps, gaps, schedule)
    PredictionsPanel.tsx  ← right panel (win probability ranking)
    WeekendSchedule.tsx   ← session list used inside SessionPanel
    CountdownTimer.tsx    ← countdown to next session
  hooks/
    useLiveStream.ts      ← SSE connection, reconnect logic, position state
    useWeekend.ts         ← fetches /api/weekend, polls every 30s
  lib/
    api.ts                ← typed fetch helpers
    teamColors.ts         ← constructor_id → hex color map (all 10 teams)
    types.ts              ← shared TypeScript interfaces
```

**No new npm dependencies** — Framer Motion already installed; SSE is native `EventSource`; SVG is native.

---

## 3. Layout

Three-column dock on a dark background (`#0a0a0a`):

| Column | Width | Content |
|--------|-------|---------|
| Left — SessionPanel | 20% | Session badge, lap counter, time remaining, top-5 gaps; or weekend schedule when no session is live |
| Center — TrackMap | 60% | SVG track outline, 20 animated driver dots |
| Right — PredictionsPanel | 20% | ML win probability ranking, updates every 15s |

**Header** (full width, above the three columns):  
Race name + round, session status badge, current date/time UTC.

---

## 4. Component Specs

### `TrackMap`
- Loads `track_paths/{circuit_id}.json` (normalized 0–1 polyline) from `GET /api/tracks/{circuit_id}`
- Renders track outline as an SVG `<polyline>` or `<path>`, white/grey on dark background
- Renders 20 `<DriverDot>` elements positioned using `cx = x * svgWidth`, `cy = y * svgHeight`
- When `isLive = false`: track opacity drops to 40%, dots freeze at last known positions, `CountdownTimer` overlays the center

### `DriverDot`
- Circle with constructor team color fill, driver number label inside
- Framer Motion `animate={{ cx, cy }}` with `transition={{ duration: 0.4, ease: "linear" }}` for smooth interpolation between OpenF1 position updates
- On hover: scales up 1.4×, shows tooltip with: driver name, current race position, predicted finish position, win probability %

### `SessionPanel` (left)
- Live state: session type badge (FP1/FP2/FP3/QUALIFYING/SPRINT/RACE) with pulsing green dot, lap `N / totalLaps`, time remaining, top-5 driver codes + gap to leader
- No-session state: `WeekendSchedule` list — all sessions for the current weekend, each row showing session name, local start time, status icon

### `PredictionsPanel` (right)
- Ranked list of all 20 drivers by `win_probability` descending
- Each row: rank number, colored team bar (4px left border), driver code, constructor name, probability %
- Polls `/api/predictions` every 15s; animates rank changes with Framer Motion layout animations

### `CountdownTimer`
- Reads next session start time from `useWeekend` hook
- Displays `DD HH:MM:SS` countdown, overlaid on the dimmed track center
- Also shows next session name (e.g. "Qualifying in 2h 14m")

### `useLiveStream`
- Opens `EventSource` to `/api/live/stream`
- Handles `position` events: updates `positions` map keyed by `driver_number`
- Handles `session` events: updates `sessionState` (type, lap, totalLaps, status)
- On error/close: exponential backoff reconnect (1s, 2s, 4s, max 30s)
- Returns `{ positions, sessionState, isLive, isConnected }`

### `useWeekend`
- Fetches `/api/weekend` on mount, polls every 30s
- Returns `{ sessions, currentSession, nextSession, currentRace }`

---

## 5. Data Flow

### Cold load sequence
1. `useWeekend` → `/api/weekend` (schedule + current/next session)
2. `fetchJSON` → `/api/live/positions` (initial dot positions)
3. `fetchJSON` → `/api/predictions` (right panel, initial render)
4. `useLiveStream` opens SSE connection

### Live session
- SSE `position` events update `positions` map at ~2Hz
- Framer Motion animates dots to new coordinates
- SSE `session` events update lap counter and gap list in SessionPanel
- PredictionsPanel polls `/api/predictions` every 15s independently

### No active session
- SSE sends heartbeat only; `useLiveStream` sets `isLive = false`
- TrackMap dims, dots freeze
- CountdownTimer reads `nextSession.start_time` from `useWeekend`
- No heavy polling — 30s weekend poll + 30s SSE heartbeat is the full network load

---

## 6. Track Path Generation

**Script:** `backend/generate_track_paths.py`

For each circuit in `CALENDAR_2026`:
1. Query OpenF1 `/sessions?circuit_key={key}&year=2024` to find a historical session key
2. Query `/location?session_key={key}` for all drivers; pick the driver with the highest record count (most complete data)
3. Identify one clean lap: find the lap whose duration is closest to the session's median lap time (avoids outlaps, safety car laps, and in-laps)
4. Extract X/Y coordinates for that lap
5. Normalize: `x_norm = (x - x_min) / (x_max - x_min)`, same for Y
6. Simplify with Ramer-Douglas-Peucker (epsilon = 0.002) to ~200–400 points
7. Save as `backend/track_paths/{circuit_id}.json`: `{"points": [[x, y], ...], "circuit_id": "...", "name": "..."}`

The 24 generated JSON files are committed to the repo as static assets and served by:  
`GET /api/tracks/{circuit_id}` → reads and returns the JSON file.

---

## 7. Team Colors

All 10 constructors mapped to their 2026 livery hex colors:

| Constructor | Color |
|---|---|
| red_bull | #3671C6 |
| mclaren | #FF8000 |
| ferrari | #E8002D |
| mercedes | #27F4D2 |
| aston_martin | #229971 |
| williams | #64C4FF |
| red_bull_racing_b | #6692FF |
| sauber | #52E252 |
| haas | #B6BABD |
| alpine | #FF87BC |

---

## 8. Error Handling

- **OpenF1 down during live session:** SSE stream catches the exception, logs it, sends a `{"event": "error", "message": "upstream unavailable"}` event; client shows a subtle "Connection issue" banner without crashing the dock
- **Track path missing for a circuit:** TrackMap renders a placeholder "Track data unavailable" message; dots are not shown
- **SSE disconnect:** `useLiveStream` reconnects with exponential backoff; dots freeze during reconnect gap
- **Predictions endpoint down:** PredictionsPanel shows last cached predictions with a "Stale" timestamp badge

---

## 9. Out of Scope

- Weather data (OpenF1 has it but requires additional integration; deferred)
- Tire compound overlays on driver dots
- Sector time / mini sector coloring
- Radio messages
- `/calendar` and `/stats` sub-pages (can be re-added later; dock is the full product for now)
