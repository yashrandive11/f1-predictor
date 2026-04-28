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
