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
  return (
    <aside className="flex flex-col h-full p-4 gap-4 overflow-y-auto border-r border-white/10">
      <div>
        <div className="text-white/40 text-xs uppercase tracking-widest mb-1">Round {race?.round ?? "—"}</div>
        <div className="text-white font-bold text-sm leading-tight">{race?.name ?? "No active race"}</div>
        <div className="text-white/50 text-xs mt-0.5">{race?.location}</div>
      </div>

      <div className="flex items-center gap-2">
        <span
          className={`w-2 h-2 rounded-full ${
            isLive ? "bg-green-400 animate-pulse" : isConnected ? "bg-yellow-400" : "bg-red-500"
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
        <div className="flex justify-between text-sm">
          <span className="text-white/50">Lap</span>
          <span className="text-white font-mono">
            {sessionState.lap} / {sessionState.total_laps}
          </span>
        </div>
      )}

      <div>
        <div className="text-white/40 text-xs uppercase tracking-widest mb-2">Weekend</div>
        <WeekendSchedule sessions={sessions} />
      </div>
    </aside>
  );
}
