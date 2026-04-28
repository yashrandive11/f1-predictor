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

const STATUS_COLORS: Record<string, string> = {
  live: "text-green-400",
  completed: "text-white/30",
  upcoming: "text-white/70",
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
          className={`flex items-center justify-between py-1.5 px-2 rounded text-xs ${
            s.status === "live" ? "bg-green-900/30 border border-green-500/30" : "border border-transparent"
          }`}
        >
          <div className="flex items-center gap-2">
            {s.status === "live" && (
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            )}
            {s.status !== "live" && <span className="w-1.5 h-1.5" />}
            <span className={`font-mono font-bold ${STATUS_COLORS[s.status]}`}>
              {SESSION_LABELS[s.type] ?? s.type.toUpperCase()}
            </span>
          </div>
          <span className={STATUS_COLORS[s.status]}>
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
