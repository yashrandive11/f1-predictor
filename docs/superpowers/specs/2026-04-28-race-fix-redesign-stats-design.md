# Race Fix + Design Overhaul + Historical Stats — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the current-race detection bug, overhaul the dock's visual design to a premium F1 aesthetic, and add a `/stats` page with championship standings, race results, and circuit records.

**Architecture:** Three independent layers built in order — backend bug fix, frontend redesign of existing components, new stats page. Each layer is independently shippable.

**Tech Stack:** FastAPI (Python), Next.js 16, React 19, Tailwind CSS v4, TypeScript, Framer Motion

---

## Layer 1 — Race Bug Fix

### Problem
`get_current_race()` reads `current_round` from `state.json` (defaults to 1 = Australian GP). Today is 2026-04-28; the correct upcoming race is derived from the calendar date.

### Fix
`backend/state_manager.py` — `get_current_race()` derives the current race from today's date:
- Find the next race whose date ≥ today (minimum by date)
- Fall back to the last race if the season is over
- `current_round` in state stays for the scheduler but no longer drives UI

```python
def get_current_race() -> dict | None:
    today = date.today()
    upcoming = [r for r in CALENDAR_2026 if date.fromisoformat(r["date"]) >= today]
    if upcoming:
        return min(upcoming, key=lambda r: r["date"])
    return CALENDAR_2026[-1] if CALENDAR_2026 else None
```

All endpoints that call `get_current_race()` — `/api/weekend`, `/api/predictions`, `/api/live/stream` — fix automatically.

---

## Layer 2 — Design Overhaul

### Visual Direction
- Base: `#080808` background
- Glass cards: `bg-white/5 backdrop-blur-sm rounded-lg border border-white/10`
- Team color accents on all driver-related elements
- Glow effects on live elements: `drop-shadow` / `box-shadow` in team or red colors
- Typography: `font-black tracking-tight` for race names, `font-mono tabular-nums` for data

### Shared Header Component
**File:** `frontend/src/components/Header.tsx` (new)

- Race name: `font-black tracking-tight text-lg text-white`
- Round badge: pill-shaped, `bg-white/10 text-white/60 text-xs`
- Nav links: `DOCK` (→ `/`) and `STATS` (→ `/stats`), active page underlined `border-b border-white/60`
- LIVE pill: red background + `box-shadow: 0 0 12px rgba(220,38,38,0.8)` glow pulse
- Reconnecting indicator: yellow/40 text
- UTC clock: `font-mono text-white/30 text-xs`

**Used by:** `app/page.tsx` and `app/stats/page.tsx` (replaces inline header in page.tsx)

### SessionPanel
**File:** `frontend/src/components/SessionPanel.tsx` (modify)

- Each session row → glass card (`bg-white/5 backdrop-blur-sm rounded-lg border border-white/10 px-3 py-2`)
- Live session: `border-l-2 border-white/60` with subtle left-glow
- Completed session: checkmark icon (`✓`) in white/30, muted text
- Upcoming session: normal text
- Lap counter: `X / Y laps` with a thin `<progress>` bar beneath (`bg-white/10` track, `bg-white/40` fill)

### PredictionsPanel
**File:** `frontend/src/components/PredictionsPanel.tsx` (modify)

- Position number: bold badge `bg-white/10 rounded text-xs font-bold w-5 h-5 flex items-center justify-center`
- Replace bare `XX.X%` text with a filled probability bar:
  - Track: `w-full h-1 bg-white/10 rounded-full`
  - Fill: team color, width = `probability * 100%`, `rounded-full transition-all duration-500`
- Constructor name: keep below driver code in white/30

### TrackMap
**File:** `frontend/src/components/TrackMap.tsx` (modify)

- Track polyline: `stroke="rgba(255,255,255,0.15)"` base + second identical polyline with `stroke="rgba(255,255,255,0.06)"` blur offset for depth
- Driver dots (`DriverDot.tsx`): team-color fill circle, 2px white/80 ring, outer glow via `filter: drop-shadow(0 0 4px <teamColor>)` that animates brighter when live
- Hover tooltip: glass card (`bg-black/80 backdrop-blur-sm border border-white/10 rounded-lg p-2`), shows driver code, team color bar, win probability

### CountdownTimer
**File:** `frontend/src/components/CountdownTimer.tsx` (modify)

- Circuit name above digits: `text-white/40 text-xs uppercase tracking-widest`
- Location / session name: `text-white/20 text-xs`
- Digit display: `font-black tabular-nums text-5xl text-white` with `DD HH:MM:SS` format
- Label below each segment: `text-white/20 text-xs uppercase tracking-widest`

### WeekendSchedule
**File:** `frontend/src/components/WeekendSchedule.tsx` (modify)

- Completed: grey text + `✓` checkmark, `opacity-50`
- Live: animated pulsing dot (`bg-red-500 animate-pulse rounded-full w-2 h-2`) + white text + `border-l-2 border-white/60` left accent
- Upcoming: white/60 text

### DriverDot
**File:** `frontend/src/components/DriverDot.tsx` (modify)

- Circle fill: team color from `getTeamColor()`
- Stroke: `white` at `0.8` opacity, `strokeWidth={1.5}`
- Drop shadow filter: `drop-shadow(0 0 4px <teamColor>)`, intensifies to `6px` when `isLive`
- Size: increase from default to `r={5}` (from ~3)

---

## Layer 3 — Stats Page

### New Files
- `frontend/src/app/stats/page.tsx`
- `frontend/src/components/StandingsTable.tsx`
- `frontend/src/components/RaceResultCard.tsx`
- `frontend/src/components/CircuitRecordsTable.tsx`
- `backend/circuit_records.py`

### Modified Files
- `backend/main.py` — add `GET /api/stats/race-results` and `GET /api/stats/circuit-records`

### Backend: `circuit_records.py`
Hard-coded dict of all-time F1 lap records per circuit:

```python
CIRCUIT_RECORDS = {
    "albert_park":   {"driver": "M. Schumacher", "time": "1:24.125", "year": 2004},
    "bahrain":       {"driver": "P. de la Rosa",  "time": "1:31.447", "year": 2005},
    "jeddah":        {"driver": "L. Hamilton",    "time": "1:30.734", "year": 2021},
    "suzuka":        {"driver": "K. Räikkönen",   "time": "1:31.540", "year": 2005},
    "shanghai":      {"driver": "M. Schumacher",  "time": "1:32.238", "year": 2004},
    "miami":         {"driver": "M. Verstappen",  "time": "1:29.708", "year": 2023},
    "imola":         {"driver": "R. Barrichello", "time": "1:20.411", "year": 2004},
    "monaco":        {"driver": "R. Barrichello", "time": "1:14.439", "year": 2004},
    "barcelona":     {"driver": "M. Verstappen",  "time": "1:16.330", "year": 2023},
    "villeneuve":    {"driver": "V. Bottas",       "time": "1:13.078", "year": 2019},
    "red_bull_ring": {"driver": "C. Sainz",        "time": "1:05.619", "year": 2020},
    "silverstone":   {"driver": "M. Verstappen",  "time": "1:27.097", "year": 2020},
    "hungaroring":   {"driver": "L. Hamilton",    "time": "1:16.627", "year": 2020},
    "spa":           {"driver": "V. Bottas",       "time": "1:46.286", "year": 2018},
    "zandvoort":     {"driver": "L. Hamilton",    "time": "1:11.097", "year": 2021},
    "monza":         {"driver": "R. Barrichello", "time": "1:21.046", "year": 2004},
    "baku":          {"driver": "C. Leclerc",     "time": "1:43.009", "year": 2019},
    "marina_bay":    {"driver": "K. Räikkönen",   "time": "1:35.867", "year": 2018},
    "cota":          {"driver": "C. Leclerc",     "time": "1:36.169", "year": 2019},
    "rodriguez":     {"driver": "V. Bottas",       "time": "1:17.774", "year": 2021},
    "interlagos":    {"driver": "V. Bottas",       "time": "1:10.540", "year": 2018},
    "las_vegas":     {"driver": "O. Piastri",      "time": "1:35.490", "year": 2023},
    "losail":        {"driver": "M. Verstappen",  "time": "1:24.319", "year": 2023},
    "yas_marina":    {"driver": "J. Button",       "time": "1:26.103", "year": 2009},
}
```

### Backend: New Endpoints in `main.py`

**`GET /api/stats/race-results`**
Returns all completed races from `completed_races.json`:
```python
@app.get("/api/stats/race-results")
def race_results():
    return {"results": get_completed_races()}
```

**`GET /api/stats/circuit-records`**
Returns the hard-coded records dict:
```python
@app.get("/api/stats/circuit-records")
def circuit_records():
    from circuit_records import CIRCUIT_RECORDS
    return {"records": CIRCUIT_RECORDS}
```

### Stats Page Layout (`/stats`)
Same `<Header>` as dock page. Three stacked sections with `gap-8` and `max-w-6xl mx-auto px-6 py-8`:

**Section 1: Championship Standings**
- Component: `<StandingsTable standings={standings} />`
- Columns: `#`, driver code + full name, team color dot, points, wins, podiums, races
- Data: `GET /api/stats/drivers`
- Top 3 rows: `border-l-2` in `#FFD700` / `#C0C0C0` / `#CD7F32`
- Empty state: "No completed races this season yet"

**Section 2: Race Results**
- Component: `<RaceResultCard result={r} />` in a horizontally scrollable flex row
- Each card: glass card, round pill, race name, date, P1/P2/P3 with team color bars and driver codes
- Data: `GET /api/stats/race-results`
- Empty state: "Season results will appear here after each race"

**Section 3: Circuit Records**
- Component: `<CircuitRecordsTable records={records} race={currentRace} />`
- Columns: circuit name, driver, time, year
- Highlights the row for the current race's circuit in `bg-white/10`
- Data: `GET /api/stats/circuit-records`

### Types to Add (`frontend/src/lib/types.ts`)
```typescript
export interface CircuitRecord {
  driver: string;
  time: string;
  year: number;
}
export interface CircuitRecordsResponse {
  records: Record<string, CircuitRecord>;
}
export interface RaceResult {
  round: number;
  circuit_id: string;
  results: { driver_id: string; position: number; constructor_id?: string }[];
  ts: string;
}
export interface RaceResultsResponse {
  results: RaceResult[];
}
```

---

## Error Handling
- All `/api/stats/*` endpoints: 404 if data missing, empty arrays gracefully handled by frontend
- Stats page: each section independently fetches; one failure doesn't blank the whole page
- Race fix: if no races in calendar, `get_current_race()` returns `None` (already handled by all callers)

## Testing
- Backend: update `test_new_endpoints.py` to verify `get_current_race()` returns date-based result
- Backend: add tests for `GET /api/stats/race-results` and `GET /api/stats/circuit-records`
- Frontend: visual verification in browser for redesigned components and stats page
