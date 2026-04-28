# Race Fix + Design Overhaul + Historical Stats — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the current-race detection bug (stuck on Round 1), overhaul the dock UI to a premium F1 aesthetic, and add a `/stats` page with championship standings, race results, and circuit records.

**Architecture:** Three independent layers built in order — backend bug fix → frontend redesign of existing components → new stats page. Each layer is independently shippable and tested.

**Tech Stack:** FastAPI (Python), Next.js 16, React 19, Tailwind CSS v4, TypeScript, Framer Motion, `next/navigation`

---

## File Map

**Modified:**
- `backend/state_manager.py` — date-based `get_current_race()`
- `backend/main.py` — two new endpoints
- `backend/tests/test_new_endpoints.py` — new endpoint tests
- `frontend/src/lib/types.ts` — new types for stats
- `frontend/src/app/page.tsx` — use `<Header>`, remove inline `useUtcClock`
- `frontend/src/components/SessionPanel.tsx` — glass redesign
- `frontend/src/components/WeekendSchedule.tsx` — glass redesign
- `frontend/src/components/PredictionsPanel.tsx` — probability bars
- `frontend/src/components/DriverDot.tsx` — glow + isLive prop
- `frontend/src/components/TrackMap.tsx` — pass isLive to DriverDot, glass tooltip
- `frontend/src/components/CountdownTimer.tsx` — dramatic redesign

**Created:**
- `backend/circuit_records.py` — hard-coded all-time lap records
- `backend/tests/test_state_manager.py` — race detection test
- `frontend/src/components/Header.tsx` — shared nav header
- `frontend/src/components/StandingsTable.tsx`
- `frontend/src/components/RaceResultCard.tsx`
- `frontend/src/components/CircuitRecordsTable.tsx`
- `frontend/src/app/stats/page.tsx`

---

## Task 1: Fix Date-Based Race Detection

**Files:**
- Modify: `backend/state_manager.py:46-49`
- Create: `backend/tests/test_state_manager.py`

- [ ] **Step 1: Write the failing test**

Create `backend/tests/test_state_manager.py`:

```python
from datetime import date


def test_get_current_race_returns_next_upcoming_race(monkeypatch):
    import state_manager
    monkeypatch.setattr(
        state_manager,
        "date",
        type("FakeDate", (), {
            "today": staticmethod(lambda: date(2026, 5, 5)),
            "fromisoformat": staticmethod(date.fromisoformat),
        })(),
    )
    race = state_manager.get_current_race()
    assert race is not None
    # On 2026-05-05, round 5 (Chinese GP, 2026-05-03) is past;
    # round 6 (Miami GP, 2026-05-10) is the next upcoming race
    assert race["round"] == 6


def test_get_current_race_falls_back_to_last_race_when_season_over(monkeypatch):
    import state_manager
    from calendar_2026 import CALENDAR_2026
    monkeypatch.setattr(
        state_manager,
        "date",
        type("FakeDate", (), {
            "today": staticmethod(lambda: date(2027, 1, 1)),
            "fromisoformat": staticmethod(date.fromisoformat),
        })(),
    )
    race = state_manager.get_current_race()
    assert race is not None
    assert race["round"] == CALENDAR_2026[-1]["round"]
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd backend && python -m pytest tests/test_state_manager.py -v
```

Expected: FAIL — tests run the old logic which returns round 1 regardless of date.

- [ ] **Step 3: Replace `get_current_race` in `state_manager.py`**

Replace lines 46-49:

```python
def get_current_race() -> dict | None:
    today = date.today()
    upcoming = [r for r in CALENDAR_2026 if date.fromisoformat(r["date"]) >= today]
    if upcoming:
        return min(upcoming, key=lambda r: r["date"])
    return CALENDAR_2026[-1] if CALENDAR_2026 else None
```

- [ ] **Step 4: Run all backend tests**

```bash
cd backend && python -m pytest tests/ -v
```

Expected: 11 passed (9 original + 2 new).

- [ ] **Step 5: Commit**

```bash
git add backend/state_manager.py backend/tests/test_state_manager.py
git commit -m "fix: derive current race from date instead of stored state"
```

---

## Task 2: Shared Header Component

**Files:**
- Create: `frontend/src/components/Header.tsx`

- [ ] **Step 1: Create `frontend/src/components/Header.tsx`**

```typescript
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Race } from "@/lib/types";

interface Props {
  race?: Race | null;
  isLive?: boolean;
  isConnected?: boolean;
}

function useUtcClock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => setTime(new Date().toUTCString().slice(17, 25) + " UTC");
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

export default function Header({ race, isLive, isConnected }: Props) {
  const pathname = usePathname();
  const utcTime = useUtcClock();

  return (
    <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 shrink-0 bg-[#080808]">
      <div className="flex items-center gap-3">
        {race ? (
          <>
            <span className="text-white font-black tracking-tight text-sm">{race.name}</span>
            <span className="text-white/40 bg-white/10 text-xs px-1.5 py-0.5 rounded font-mono">
              R{race.round}
            </span>
          </>
        ) : (
          <span className="text-white/80 text-sm font-black tracking-tight">F1 DOCK 2026</span>
        )}
      </div>

      <div className="flex items-center gap-4">
        {isLive && (
          <span
            className="text-xs bg-red-600 text-white px-2 py-0.5 rounded-full font-bold"
            style={{ boxShadow: "0 0 12px rgba(220,38,38,0.8)" }}
          >
            LIVE
          </span>
        )}
        {isConnected === false && (
          <span className="text-xs text-yellow-400/70">Reconnecting…</span>
        )}
        <span className="text-white/30 text-xs font-mono">{utcTime}</span>
        <nav className="flex items-center gap-3 border-l border-white/10 pl-4">
          <Link
            href="/"
            className={`text-xs font-bold tracking-widest uppercase transition-colors ${
              pathname === "/"
                ? "text-white border-b border-white/60 pb-0.5"
                : "text-white/40 hover:text-white/70"
            }`}
          >
            Dock
          </Link>
          <Link
            href="/stats"
            className={`text-xs font-bold tracking-widest uppercase transition-colors ${
              pathname === "/stats"
                ? "text-white border-b border-white/60 pb-0.5"
                : "text-white/40 hover:text-white/70"
            }`}
          >
            Stats
          </Link>
        </nav>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/Header.tsx
git commit -m "feat(frontend): add shared Header component with nav links and UTC clock"
```

---

## Task 3: Redesign SessionPanel and WeekendSchedule

**Files:**
- Modify: `frontend/src/components/SessionPanel.tsx`
- Modify: `frontend/src/components/WeekendSchedule.tsx`

- [ ] **Step 1: Replace `frontend/src/components/WeekendSchedule.tsx`**

```typescript
import type { Session } from "@/lib/types";

const SESSION_LABELS: Record<string, string> = {
  fp1: "FP1",
  fp2: "FP2",
  fp3: "FP3",
  qualifying: "QUALI",
  sprint_qualifying: "SQ",
  sprint: "SPRINT",
  race: "RACE",
};

interface Props {
  sessions: Session[];
}

export default function WeekendSchedule({ sessions }: Props) {
  return (
    <div className="space-y-1">
      {sessions.map((s) => (
        <div
          key={s.type}
          className={`flex items-center justify-between py-1.5 px-2 rounded-lg text-xs bg-white/5 border ${
            s.status === "live"
              ? "border-white/20 border-l-2 border-l-white/60"
              : "border-white/5"
          } ${s.status === "completed" ? "opacity-50" : ""}`}
        >
          <div className="flex items-center gap-2">
            {s.status === "live" ? (
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shrink-0" />
            ) : s.status === "completed" ? (
              <span className="text-white/40 text-xs leading-none shrink-0">✓</span>
            ) : (
              <span className="w-1.5 h-1.5 shrink-0" />
            )}
            <span
              className={`font-mono font-bold ${
                s.status === "live"
                  ? "text-white"
                  : s.status === "completed"
                  ? "text-white/30"
                  : "text-white/60"
              }`}
            >
              {SESSION_LABELS[s.type] ?? s.type.toUpperCase()}
            </span>
          </div>
          <span
            className={
              s.status === "live"
                ? "text-white"
                : s.status === "completed"
                ? "text-white/30"
                : "text-white/50"
            }
          >
            {new Date(s.start_time).toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              timeZoneName: "short",
            })}
          </span>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Replace `frontend/src/components/SessionPanel.tsx`**

```typescript
import type { SessionState, Session, Race } from "@/lib/types";
import WeekendSchedule from "./WeekendSchedule";

const SESSION_DISPLAY: Record<string, string> = {
  fp1: "FREE PRACTICE 1",
  fp2: "FREE PRACTICE 2",
  fp3: "FREE PRACTICE 3",
  qualifying: "QUALIFYING",
  sprint_qualifying: "SPRINT QUALIFYING",
  sprint: "SPRINT",
  race: "RACE",
};

interface Props {
  race: Race | null;
  sessions: Session[];
  sessionState: SessionState | null;
  isLive: boolean;
  isConnected: boolean;
}

export default function SessionPanel({ race, sessions, sessionState, isLive, isConnected }: Props) {
  const lapProgress =
    sessionState && sessionState.total_laps > 0
      ? (sessionState.lap / sessionState.total_laps) * 100
      : 0;

  return (
    <aside className="flex flex-col h-full p-4 gap-4 overflow-y-auto border-r border-white/10 bg-[#080808]">
      <div className="bg-white/5 backdrop-blur-sm rounded-lg border border-white/10 p-3">
        <div className="text-white/40 text-xs uppercase tracking-widest mb-1">
          Round {race?.round ?? "—"}
        </div>
        <div className="text-white font-black tracking-tight text-sm leading-tight">
          {race?.name ?? "No active race"}
        </div>
        <div className="text-white/40 text-xs mt-0.5">{race?.location}</div>
      </div>

      <div className="flex items-center gap-2 px-1">
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${
            isLive
              ? "bg-green-400 animate-pulse"
              : isConnected
              ? "bg-yellow-400"
              : "bg-red-500"
          }`}
        />
        <span className="text-xs text-white/60">
          {isLive
            ? sessionState
              ? SESSION_DISPLAY[sessionState.type] ?? sessionState.type.toUpperCase()
              : "LIVE"
            : isConnected
            ? "CONNECTED · NO SESSION"
            : "CONNECTING…"}
        </span>
      </div>

      {isLive && sessionState && sessionState.total_laps > 0 && (
        <div className="bg-white/5 backdrop-blur-sm rounded-lg border border-white/10 p-3">
          <div className="flex justify-between text-xs mb-2">
            <span className="text-white/40 uppercase tracking-widest">Lap</span>
            <span className="text-white font-mono font-bold">
              {sessionState.lap} / {sessionState.total_laps}
            </span>
          </div>
          <div className="w-full h-1 bg-white/10 rounded-full">
            <div
              className="h-1 bg-white/60 rounded-full transition-all duration-500"
              style={{ width: `${lapProgress}%` }}
            />
          </div>
        </div>
      )}

      <div>
        <div className="text-white/40 text-xs uppercase tracking-widest mb-2">Weekend</div>
        <WeekendSchedule sessions={sessions} />
      </div>
    </aside>
  );
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/SessionPanel.tsx frontend/src/components/WeekendSchedule.tsx
git commit -m "feat(frontend): redesign SessionPanel and WeekendSchedule with glass cards"
```

---

## Task 4: Redesign PredictionsPanel

**Files:**
- Modify: `frontend/src/components/PredictionsPanel.tsx`

- [ ] **Step 1: Replace `frontend/src/components/PredictionsPanel.tsx`**

```typescript
"use client";
import { motion, AnimatePresence } from "framer-motion";
import { getTeamColor } from "@/lib/teamColors";
import type { Prediction } from "@/lib/types";

interface Props {
  predictions: Prediction[];
}

export default function PredictionsPanel({ predictions }: Props) {
  return (
    <aside className="flex flex-col h-full p-4 gap-3 overflow-y-auto border-l border-white/10 bg-[#080808]">
      <div className="text-white/40 text-xs uppercase tracking-widest">Win Probability</div>
      <div className="space-y-1.5">
        <AnimatePresence>
          {predictions.map((p, i) => {
            const teamColor = getTeamColor(p.constructor_id);
            return (
              <motion.div
                key={p.driver_id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white/5 backdrop-blur-sm rounded-lg border border-white/10 p-2.5"
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-white/40 font-mono text-xs font-bold bg-white/10 rounded w-5 h-5 flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <div
                    className="w-1 h-5 rounded-full shrink-0"
                    style={{ backgroundColor: teamColor }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-xs font-mono font-bold">{p.driver_code}</div>
                    <div className="text-white/30 text-xs truncate">
                      {p.constructor_id.replace(/_/g, " ")}
                    </div>
                  </div>
                  <span className="text-white/60 text-xs font-mono shrink-0">
                    {(p.win_probability * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="w-full h-1 bg-white/10 rounded-full">
                  <div
                    className="h-1 rounded-full transition-all duration-500"
                    style={{
                      width: `${p.win_probability * 100}%`,
                      backgroundColor: teamColor,
                    }}
                  />
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {predictions.length === 0 && (
          <div className="text-white/30 text-xs text-center py-4">No predictions available</div>
        )}
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/PredictionsPanel.tsx
git commit -m "feat(frontend): redesign PredictionsPanel with team-color probability bars"
```

---

## Task 5: Redesign DriverDot and TrackMap

**Files:**
- Modify: `frontend/src/components/DriverDot.tsx`
- Modify: `frontend/src/components/TrackMap.tsx`

- [ ] **Step 1: Replace `frontend/src/components/DriverDot.tsx`**

```typescript
"use client";
import { motion } from "framer-motion";
import type { Prediction } from "@/lib/types";

interface Props {
  driverNumber: number;
  driverCode: string;
  constructorId: string;
  color: string;
  cx: number;
  cy: number;
  isLive: boolean;
  prediction?: Prediction;
  onHover: (driverNumber: number | null, cx: number, cy: number) => void;
}

export default function DriverDot({ driverNumber, color, cx, cy, isLive, onHover }: Props) {
  const shadowSize = isLive ? "0 0 8px" : "0 0 4px";
  return (
    <motion.g
      animate={{ x: cx, y: cy }}
      transition={{ duration: 0.35, ease: "linear" }}
      onHoverStart={() => onHover(driverNumber, cx, cy)}
      onHoverEnd={() => onHover(null, 0, 0)}
      style={{
        cursor: "pointer",
        filter: `drop-shadow(${shadowSize} ${color})`,
      }}
    >
      <motion.circle
        r={5}
        fill={color}
        stroke="rgba(255,255,255,0.8)"
        strokeWidth={1.5}
        whileHover={{ r: 7 }}
        transition={{ duration: 0.15 }}
      />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={5}
        fontWeight="bold"
        fill="white"
        pointerEvents="none"
      >
        {driverNumber}
      </text>
    </motion.g>
  );
}
```

- [ ] **Step 2: Update `frontend/src/components/TrackMap.tsx`**

Replace the full file:

```typescript
"use client";
import { useEffect, useState, useRef } from "react";
import { fetchJSON } from "@/lib/api";
import { getTeamColor } from "@/lib/teamColors";
import DriverDot from "./DriverDot";
import type { TrackPath, CarPosition, Prediction, Driver } from "@/lib/types";

interface TooltipData {
  driverNumber: number;
  x: number;
  y: number;
}

interface Props {
  circuitId: string | undefined;
  positions: Map<number, CarPosition>;
  drivers: Driver[];
  predictions: Prediction[];
  isLive: boolean;
}

export default function TrackMap({ circuitId, positions, drivers, predictions, isLive }: Props) {
  const [trackPath, setTrackPath] = useState<TrackPath | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [svgSize, setSvgSize] = useState({ w: 800, h: 600 });

  useEffect(() => {
    if (!circuitId) return;
    setLoadError(false);
    fetchJSON<TrackPath>(`/api/tracks/${circuitId}`)
      .then(setTrackPath)
      .catch(() => setLoadError(true));
  }, [circuitId]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      setSvgSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleHover = (driverNumber: number | null, cx: number, cy: number) => {
    setTooltip(driverNumber ? { driverNumber, x: cx, y: cy } : null);
  };

  const trackPoints = trackPath?.points ?? [];
  const polylineStr = trackPoints
    .map(([x, y]) => `${x * svgSize.w},${y * svgSize.h}`)
    .join(" ");

  const tooltipDriver = tooltip
    ? drivers.find((d) => d.number === tooltip.driverNumber)
    : null;
  const tooltipPred = tooltipDriver
    ? predictions.find((p) => p.driver_id === tooltipDriver.driver_id)
    : null;

  return (
    <div ref={containerRef} className="relative w-full h-full">
      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center text-white/40 text-sm">
          Track data unavailable for this circuit
        </div>
      )}

      <svg
        width={svgSize.w}
        height={svgSize.h}
        className="w-full h-full"
        style={{ opacity: isLive ? 1 : 0.5 }}
      >
        {/* Track base layer */}
        {trackPoints.length > 0 && (
          <polyline
            points={polylineStr}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={14}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {/* Track surface layer */}
        {trackPoints.length > 0 && (
          <polyline
            points={polylineStr}
            fill="none"
            stroke="rgba(255,255,255,0.20)"
            strokeWidth={8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Driver dots */}
        {drivers.map((driver) => {
          const pos = positions.get(driver.number);
          if (!pos) return null;
          return (
            <DriverDot
              key={driver.number}
              driverNumber={driver.number}
              driverCode={driver.driver_code}
              constructorId={driver.constructor_id}
              color={getTeamColor(driver.constructor_id)}
              cx={pos.x * svgSize.w}
              cy={pos.y * svgSize.h}
              isLive={isLive}
              prediction={predictions.find((p) => p.driver_id === driver.driver_id)}
              onHover={handleHover}
            />
          );
        })}
      </svg>

      {/* Hover tooltip */}
      {tooltip && tooltipDriver && (
        <div
          className="absolute z-20 pointer-events-none bg-black/80 backdrop-blur-sm border border-white/10 rounded-lg px-3 py-2 text-xs text-white min-w-[140px]"
          style={{
            left: Math.min(tooltip.x + 16, svgSize.w - 160),
            top: Math.max(tooltip.y - 60, 8),
          }}
        >
          <div className="font-black tracking-tight text-sm">{tooltipDriver.driver_code}</div>
          <div className="text-white/50">{tooltipDriver.driver_id.replace(/_/g, " ")}</div>
          {tooltipPred && (
            <>
              <div className="mt-1 text-white/70 font-mono">P{tooltipPred.predicted_position}</div>
              <div className="text-white/70 font-mono">
                {(tooltipPred.win_probability * 100).toFixed(1)}% win
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/DriverDot.tsx frontend/src/components/TrackMap.tsx
git commit -m "feat(frontend): redesign DriverDot with team-color glow, update TrackMap track strokes and tooltip"
```

---

## Task 6: Redesign CountdownTimer

**Files:**
- Modify: `frontend/src/components/CountdownTimer.tsx`

- [ ] **Step 1: Replace `frontend/src/components/CountdownTimer.tsx`**

```typescript
"use client";
import { useEffect, useState } from "react";
import type { Session } from "@/lib/types";

interface Props {
  nextSession: Session | null;
  circuitName?: string;
}

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

function formatParts(ms: number): { d: string; h: string; m: string; s: string } {
  if (ms <= 0) return { d: "00", h: "00", m: "00", s: "00" };
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return { d: pad(d), h: pad(h), m: pad(m), s: pad(s) };
}

const SEGMENTS = [
  { key: "d", label: "DAYS" },
  { key: "h", label: "HRS" },
  { key: "m", label: "MIN" },
  { key: "s", label: "SEC" },
] as const;

export default function CountdownTimer({ nextSession, circuitName }: Props) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!nextSession) return;
    const tick = () =>
      setRemaining(Math.max(0, new Date(nextSession.start_time).getTime() - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [nextSession]);

  if (!nextSession) return null;

  const parts = formatParts(remaining);

  return (
    <div className="flex flex-col items-center justify-center gap-3 text-center">
      {circuitName && (
        <div className="text-white/30 text-xs uppercase tracking-widest">{circuitName}</div>
      )}
      <div className="text-white/40 text-xs uppercase tracking-widest">{nextSession.name}</div>
      <div className="flex items-end gap-3">
        {SEGMENTS.map(({ key, label }) => (
          <div key={key} className="flex flex-col items-center">
            <span className="font-black tabular-nums text-5xl text-white leading-none">
              {parts[key]}
            </span>
            <span className="text-white/20 text-xs uppercase tracking-widest mt-1">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/CountdownTimer.tsx
git commit -m "feat(frontend): redesign CountdownTimer with dramatic segmented display"
```

---

## Task 7: Update page.tsx to Use Header

**Files:**
- Modify: `frontend/src/app/page.tsx`

- [ ] **Step 1: Replace `frontend/src/app/page.tsx`**

```typescript
"use client";
import { useEffect, useState, useCallback } from "react";
import { fetchJSON } from "@/lib/api";
import { useLiveStream } from "@/hooks/useLiveStream";
import { useWeekend } from "@/hooks/useWeekend";
import Header from "@/components/Header";
import TrackMap from "@/components/TrackMap";
import SessionPanel from "@/components/SessionPanel";
import PredictionsPanel from "@/components/PredictionsPanel";
import CountdownTimer from "@/components/CountdownTimer";
import type { Driver, LivePositionsResponse, CarPosition, Prediction, PredictionsResponse } from "@/lib/types";

export default function DockPage() {
  const { positions: ssePositions, sessionState, isLive, isConnected } = useLiveStream();
  const { race, sessions, nextSession } = useWeekend();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [seedPositions, setSeedPositions] = useState<Map<number, CarPosition>>(new Map());
  const [predictions, setPredictions] = useState<Prediction[]>([]);

  const positions: Map<number, CarPosition> = ssePositions.size > 0 ? ssePositions : seedPositions;

  useEffect(() => {
    fetchJSON<{ drivers: Driver[] }>("/api/drivers")
      .then((r) => setDrivers(r.drivers))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchJSON<LivePositionsResponse>("/api/live/positions")
      .then((r) => {
        const m = new Map<number, CarPosition>();
        r.positions.forEach((p) => m.set(p.driver_number, p));
        setSeedPositions(m);
      })
      .catch(() => {});
  }, []);

  const loadPredictions = useCallback(async () => {
    try {
      const r = await fetchJSON<PredictionsResponse>("/api/predictions");
      setPredictions(r.predictions ?? []);
    } catch {}
  }, []);

  useEffect(() => {
    loadPredictions();
    const id = setInterval(loadPredictions, 15_000);
    return () => clearInterval(id);
  }, [loadPredictions]);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#080808]">
      <Header race={race} isLive={isLive} isConnected={isConnected} />

      <div className="flex flex-1 overflow-hidden">
        <div className="w-[20%] min-w-[200px] max-w-[280px] h-full shrink-0">
          <SessionPanel
            race={race}
            sessions={sessions}
            sessionState={sessionState}
            isLive={isLive}
            isConnected={isConnected}
          />
        </div>

        <div className="flex-1 relative h-full overflow-hidden">
          <TrackMap
            circuitId={race?.circuit_id}
            positions={positions}
            drivers={drivers}
            predictions={predictions}
            isLive={isLive}
          />
          {!isLive && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <CountdownTimer nextSession={nextSession} circuitName={race?.name} />
            </div>
          )}
        </div>

        <div className="w-[20%] min-w-[200px] max-w-[280px] h-full shrink-0">
          <PredictionsPanel predictions={predictions} />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/app/page.tsx
git commit -m "feat(frontend): use shared Header component in dock page, apply #080808 background"
```

---

## Task 8: Add Stats Types to types.ts

**Files:**
- Modify: `frontend/src/lib/types.ts`

- [ ] **Step 1: Append new types to `frontend/src/lib/types.ts`**

Add these at the end of the file (after the existing `LivePositionsResponse` interface):

```typescript
export interface DriverStat {
  driver_id: string;
  wins: number;
  podiums: number;
  points: number;
  races: number;
}

export interface DriverStatsResponse {
  standings: DriverStat[];
}

export interface CircuitRecord {
  name: string;
  driver: string;
  time: string;
  year: number;
}

export interface CircuitRecordsResponse {
  records: Record<string, CircuitRecord>;
}

export interface RaceResultEntry {
  driver_id: string;
  position: number;
  constructor_id?: string;
}

export interface RaceResult {
  round: number;
  circuit_id: string;
  name?: string;
  date?: string;
  results: RaceResultEntry[];
  ts: string;
}

export interface RaceResultsResponse {
  results: RaceResult[];
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/lib/types.ts
git commit -m "feat(frontend): add DriverStat, CircuitRecord, RaceResult types for stats page"
```

---

## Task 9: Backend — circuit_records.py and New Endpoints

**Files:**
- Create: `backend/circuit_records.py`
- Modify: `backend/main.py` (add 2 endpoints)
- Modify: `backend/tests/test_new_endpoints.py` (add 2 tests)

- [ ] **Step 1: Write failing tests for the two new endpoints**

Add to end of `backend/tests/test_new_endpoints.py`:

```python
def test_race_results_endpoint():
    client = get_client()
    r = client.get("/api/stats/race-results")
    assert r.status_code == 200
    data = r.json()
    assert "results" in data
    assert isinstance(data["results"], list)


def test_circuit_records_endpoint():
    client = get_client()
    r = client.get("/api/stats/circuit-records")
    assert r.status_code == 200
    data = r.json()
    assert "records" in data
    assert "bahrain" in data["records"]
    rec = data["records"]["bahrain"]
    assert "name" in rec
    assert "driver" in rec
    assert "time" in rec
    assert "year" in rec
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd backend && python -m pytest tests/test_new_endpoints.py::test_race_results_endpoint tests/test_new_endpoints.py::test_circuit_records_endpoint -v
```

Expected: FAIL with 404.

- [ ] **Step 3: Create `backend/circuit_records.py`**

```python
"""Hard-coded all-time F1 lap records per circuit."""

CIRCUIT_RECORDS = {
    "albert_park":   {"name": "Albert Park",        "driver": "M. Schumacher", "time": "1:24.125", "year": 2004},
    "bahrain":       {"name": "Bahrain",             "driver": "P. de la Rosa",  "time": "1:31.447", "year": 2005},
    "jeddah":        {"name": "Jeddah",              "driver": "L. Hamilton",    "time": "1:30.734", "year": 2021},
    "suzuka":        {"name": "Suzuka",              "driver": "K. Räikkönen",   "time": "1:31.540", "year": 2005},
    "shanghai":      {"name": "Shanghai",            "driver": "M. Schumacher",  "time": "1:32.238", "year": 2004},
    "miami":         {"name": "Miami",               "driver": "M. Verstappen",  "time": "1:29.708", "year": 2023},
    "imola":         {"name": "Imola",               "driver": "R. Barrichello", "time": "1:20.411", "year": 2004},
    "monaco":        {"name": "Monaco",              "driver": "R. Barrichello", "time": "1:14.439", "year": 2004},
    "barcelona":     {"name": "Barcelona",           "driver": "M. Verstappen",  "time": "1:16.330", "year": 2023},
    "villeneuve":    {"name": "Montreal",            "driver": "V. Bottas",      "time": "1:13.078", "year": 2019},
    "red_bull_ring": {"name": "Red Bull Ring",       "driver": "C. Sainz",       "time": "1:05.619", "year": 2020},
    "silverstone":   {"name": "Silverstone",         "driver": "M. Verstappen",  "time": "1:27.097", "year": 2020},
    "hungaroring":   {"name": "Hungaroring",         "driver": "L. Hamilton",    "time": "1:16.627", "year": 2020},
    "spa":           {"name": "Spa-Francorchamps",   "driver": "V. Bottas",      "time": "1:46.286", "year": 2018},
    "zandvoort":     {"name": "Zandvoort",           "driver": "L. Hamilton",    "time": "1:11.097", "year": 2021},
    "monza":         {"name": "Monza",               "driver": "R. Barrichello", "time": "1:21.046", "year": 2004},
    "baku":          {"name": "Baku",                "driver": "C. Leclerc",     "time": "1:43.009", "year": 2019},
    "marina_bay":    {"name": "Singapore",           "driver": "K. Räikkönen",   "time": "1:35.867", "year": 2018},
    "cota":          {"name": "Circuit of the Americas", "driver": "C. Leclerc", "time": "1:36.169", "year": 2019},
    "rodriguez":     {"name": "Mexico City",         "driver": "V. Bottas",      "time": "1:17.774", "year": 2021},
    "interlagos":    {"name": "Interlagos",          "driver": "V. Bottas",      "time": "1:10.540", "year": 2018},
    "las_vegas":     {"name": "Las Vegas",           "driver": "O. Piastri",     "time": "1:35.490", "year": 2023},
    "losail":        {"name": "Lusail",              "driver": "M. Verstappen",  "time": "1:24.319", "year": 2023},
    "yas_marina":    {"name": "Yas Marina",          "driver": "J. Button",      "time": "1:26.103", "year": 2009},
}
```

- [ ] **Step 4: Add two endpoints to `backend/main.py`**

Add after the existing `GET /api/stats/drivers` endpoint (after line 233):

```python
@app.get("/api/stats/race-results")
def race_results():
    completed = get_completed_races()
    enriched = []
    for race in completed:
        cal_race = next((r for r in CALENDAR_2026 if r["round"] == race.get("round")), None)
        enriched.append({
            **race,
            "name": cal_race["name"] if cal_race else f"Round {race.get('round')}",
            "date": cal_race["date"] if cal_race else None,
        })
    return {"results": enriched}


@app.get("/api/stats/circuit-records")
def circuit_records_endpoint():
    from circuit_records import CIRCUIT_RECORDS
    return {"records": CIRCUIT_RECORDS}
```

- [ ] **Step 5: Run all backend tests**

```bash
cd backend && python -m pytest tests/ -v
```

Expected: 13 passed.

- [ ] **Step 6: Commit**

```bash
git add backend/circuit_records.py backend/main.py backend/tests/test_new_endpoints.py
git commit -m "feat(backend): add circuit_records.py and /api/stats/race-results + /api/stats/circuit-records endpoints"
```

---

## Task 10: StandingsTable Component

**Files:**
- Create: `frontend/src/components/StandingsTable.tsx`

- [ ] **Step 1: Create `frontend/src/components/StandingsTable.tsx`**

```typescript
import type { DriverStat, Driver } from "@/lib/types";
import { getTeamColor } from "@/lib/teamColors";

interface Props {
  standings: DriverStat[];
  drivers: Driver[];
}

const POSITION_ACCENT: Record<number, string> = {
  1: "#FFD700",
  2: "#C0C0C0",
  3: "#CD7F32",
};

export default function StandingsTable({ standings, drivers }: Props) {
  if (standings.length === 0) {
    return (
      <div className="text-white/30 text-sm text-center py-8">
        No completed races this season yet
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-white/30 uppercase tracking-widest border-b border-white/10">
            <th className="text-left py-2 pr-4 pl-3 font-normal">#</th>
            <th className="text-left py-2 pr-4 font-normal">Driver</th>
            <th className="text-right py-2 pr-4 font-normal">PTS</th>
            <th className="text-right py-2 pr-4 font-normal">Wins</th>
            <th className="text-right py-2 pr-4 font-normal">POD</th>
            <th className="text-right py-2 font-normal">Races</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((s, i) => {
            const pos = i + 1;
            const accent = POSITION_ACCENT[pos];
            const driver = drivers.find((d) => d.driver_id === s.driver_id);
            const teamColor = driver ? getTeamColor(driver.constructor_id) : "#ffffff";
            const displayCode = driver
              ? driver.driver_code
              : s.driver_id.split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

            return (
              <tr
                key={s.driver_id}
                className="border-b border-white/5 hover:bg-white/5 transition-colors"
                style={accent ? { borderLeft: `2px solid ${accent}` } : { borderLeft: "2px solid transparent" }}
              >
                <td
                  className="py-2 pr-4 pl-3 font-mono font-bold"
                  style={{ color: accent ?? "rgba(255,255,255,0.4)" }}
                >
                  {pos}
                </td>
                <td className="py-2 pr-4">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: teamColor }}
                    />
                    <span className="font-mono font-bold text-white">{displayCode}</span>
                  </div>
                </td>
                <td className="py-2 pr-4 text-right font-mono font-bold text-white">{s.points}</td>
                <td className="py-2 pr-4 text-right font-mono text-white/60">{s.wins}</td>
                <td className="py-2 pr-4 text-right font-mono text-white/60">{s.podiums}</td>
                <td className="py-2 text-right font-mono text-white/40">{s.races}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/StandingsTable.tsx
git commit -m "feat(frontend): add StandingsTable component with podium position accents"
```

---

## Task 11: RaceResultCard Component

**Files:**
- Create: `frontend/src/components/RaceResultCard.tsx`

- [ ] **Step 1: Create `frontend/src/components/RaceResultCard.tsx`**

```typescript
import type { RaceResult, Driver } from "@/lib/types";
import { getTeamColor } from "@/lib/teamColors";

interface Props {
  result: RaceResult;
  drivers: Driver[];
}

const PODIUM_LABELS = ["P1", "P2", "P3"];
const PODIUM_COLORS = ["#FFD700", "#C0C0C0", "#CD7F32"];

export default function RaceResultCard({ result, drivers }: Props) {
  const podium = result.results
    .filter((r) => r.position <= 3)
    .sort((a, b) => a.position - b.position);

  const getDriver = (driver_id: string) =>
    drivers.find((d) => d.driver_id === driver_id);

  return (
    <div className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-4 shrink-0 w-[200px]">
      <div className="text-white/40 text-xs font-mono mb-1">R{result.round}</div>
      <div className="text-white font-black tracking-tight text-sm leading-tight mb-1">
        {result.name ?? result.circuit_id.replace(/_/g, " ")}
      </div>
      <div className="text-white/30 text-xs mb-3">
        {result.date
          ? new Date(result.date).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })
          : ""}
      </div>
      <div className="space-y-1.5">
        {podium.map((p, i) => {
          const driver = getDriver(p.driver_id);
          const teamColor = p.constructor_id
            ? getTeamColor(p.constructor_id)
            : driver
            ? getTeamColor(driver.constructor_id)
            : "#ffffff";
          const code = driver
            ? driver.driver_code
            : p.driver_id.split("_").pop()?.toUpperCase() ?? "???";
          return (
            <div key={p.driver_id} className="flex items-center gap-2">
              <span
                className="text-xs font-bold font-mono w-5 shrink-0"
                style={{ color: PODIUM_COLORS[i] }}
              >
                {PODIUM_LABELS[i]}
              </span>
              <div
                className="w-1 h-4 rounded-full shrink-0"
                style={{ backgroundColor: teamColor }}
              />
              <span className="text-white text-xs font-mono">{code}</span>
            </div>
          );
        })}
        {podium.length === 0 && (
          <div className="text-white/30 text-xs">No results recorded</div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/RaceResultCard.tsx
git commit -m "feat(frontend): add RaceResultCard component showing podium with team colors"
```

---

## Task 12: CircuitRecordsTable Component

**Files:**
- Create: `frontend/src/components/CircuitRecordsTable.tsx`

- [ ] **Step 1: Create `frontend/src/components/CircuitRecordsTable.tsx`**

```typescript
import type { CircuitRecord } from "@/lib/types";

interface Props {
  records: Record<string, CircuitRecord>;
  currentCircuitId?: string;
}

export default function CircuitRecordsTable({ records, currentCircuitId }: Props) {
  const entries = Object.entries(records).sort(([, a], [, b]) =>
    a.name.localeCompare(b.name)
  );

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-white/30 uppercase tracking-widest border-b border-white/10">
            <th className="text-left py-2 pr-6 font-normal">Circuit</th>
            <th className="text-left py-2 pr-6 font-normal">Record Holder</th>
            <th className="text-right py-2 pr-6 font-normal">Time</th>
            <th className="text-right py-2 font-normal">Year</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([circuitId, rec]) => (
            <tr
              key={circuitId}
              className={`border-b border-white/5 transition-colors ${
                circuitId === currentCircuitId
                  ? "bg-white/10"
                  : "hover:bg-white/5"
              }`}
            >
              <td className="py-2 pr-6 text-white/80">
                {rec.name}
                {circuitId === currentCircuitId && (
                  <span className="ml-2 text-white/40 bg-white/10 px-1.5 py-0.5 rounded text-xs">
                    Next
                  </span>
                )}
              </td>
              <td className="py-2 pr-6 text-white/50">{rec.driver}</td>
              <td className="py-2 pr-6 text-right font-mono text-white">{rec.time}</td>
              <td className="py-2 text-right font-mono text-white/40">{rec.year}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/CircuitRecordsTable.tsx
git commit -m "feat(frontend): add CircuitRecordsTable component highlighting current circuit"
```

---

## Task 13: Stats Page

**Files:**
- Create: `frontend/src/app/stats/page.tsx`

- [ ] **Step 1: Create `frontend/src/app/stats/page.tsx`**

```typescript
"use client";
import { useEffect, useState } from "react";
import { fetchJSON } from "@/lib/api";
import Header from "@/components/Header";
import StandingsTable from "@/components/StandingsTable";
import RaceResultCard from "@/components/RaceResultCard";
import CircuitRecordsTable from "@/components/CircuitRecordsTable";
import type {
  DriverStat,
  DriverStatsResponse,
  RaceResult,
  RaceResultsResponse,
  CircuitRecord,
  CircuitRecordsResponse,
  Driver,
  WeekendResponse,
} from "@/lib/types";

export default function StatsPage() {
  const [standings, setStandings] = useState<DriverStat[]>([]);
  const [raceResults, setRaceResults] = useState<RaceResult[]>([]);
  const [circuitRecords, setCircuitRecords] = useState<Record<string, CircuitRecord>>({});
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [currentCircuitId, setCurrentCircuitId] = useState<string | undefined>();

  useEffect(() => {
    Promise.all([
      fetchJSON<DriverStatsResponse>("/api/stats/drivers"),
      fetchJSON<RaceResultsResponse>("/api/stats/race-results"),
      fetchJSON<CircuitRecordsResponse>("/api/stats/circuit-records"),
      fetchJSON<{ drivers: Driver[] }>("/api/drivers"),
      fetchJSON<WeekendResponse>("/api/weekend"),
    ])
      .then(([stats, results, records, driverData, weekend]) => {
        setStandings(stats.standings);
        setRaceResults(results.results);
        setCircuitRecords(records.records);
        setDrivers(driverData.drivers);
        setCurrentCircuitId(weekend.race?.circuit_id);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-[#080808]">
      <Header />

      <main className="max-w-6xl mx-auto w-full px-6 py-8 space-y-12">
        <section>
          <h2 className="text-white/40 text-xs uppercase tracking-widest mb-4">
            Championship Standings
          </h2>
          <div className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-4">
            <StandingsTable standings={standings} drivers={drivers} />
          </div>
        </section>

        <section>
          <h2 className="text-white/40 text-xs uppercase tracking-widest mb-4">Race Results</h2>
          {raceResults.length === 0 ? (
            <div className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-8 text-white/30 text-sm text-center">
              Season results will appear here after each race
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-2">
              {raceResults.map((r) => (
                <RaceResultCard key={r.round} result={r} drivers={drivers} />
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="text-white/40 text-xs uppercase tracking-widest mb-4">
            Circuit Records
          </h2>
          <div className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-4">
            <CircuitRecordsTable
              records={circuitRecords}
              currentCircuitId={currentCircuitId}
            />
          </div>
        </section>
      </main>
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors.

- [ ] **Step 3: Run all backend tests one final time**

```bash
cd backend && python -m pytest tests/ -v
```

Expected: 13 passed.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/app/stats/page.tsx
git commit -m "feat(frontend): add /stats page with standings, race results, and circuit records"
```
