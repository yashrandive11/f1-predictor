"use client";
import { useEffect, useState } from "react";
import type { Session } from "@/lib/types";

interface Props {
  nextSession: Session | null;
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return "00:00:00";
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (d > 0) return `${d}d ${h.toString().padStart(2, "0")}h ${m.toString().padStart(2, "0")}m`;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export default function CountdownTimer({ nextSession }: Props) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!nextSession) return;
    const tick = () => {
      const diff = new Date(nextSession.start_time).getTime() - Date.now();
      setRemaining(Math.max(0, diff));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [nextSession]);

  if (!nextSession) return null;

  return (
    <div className="flex flex-col items-center justify-center gap-2 text-center">
      <div className="text-white/40 text-xs uppercase tracking-widest">
        {nextSession.name} in
      </div>
      <div className="text-4xl font-mono font-bold text-white tabular-nums">
        {formatCountdown(remaining)}
      </div>
    </div>
  );
}
