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
