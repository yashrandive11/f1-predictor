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
