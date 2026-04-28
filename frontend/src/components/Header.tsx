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
    const tick = () => {
      const now = new Date();
      const h = now.getUTCHours().toString().padStart(2, "0");
      const m = now.getUTCMinutes().toString().padStart(2, "0");
      const s = now.getUTCSeconds().toString().padStart(2, "0");
      setTime(`${h}:${m}:${s} UTC`);
    };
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
