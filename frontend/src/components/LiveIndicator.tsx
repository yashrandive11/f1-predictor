"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Radio, Wifi, WifiOff } from "lucide-react";
import { fetchJSON } from "@/lib/api";
import type { SchedulerStatus } from "@/lib/api";

export default function LiveIndicator() {
  const [status, setStatus] = useState<SchedulerStatus | null>(null);
  const [backendUp, setBackendUp] = useState(false);

  useEffect(() => {
    const poll = async () => {
      try {
        const s = await fetchJSON<SchedulerStatus>("/api/scheduler/status");
        setStatus(s);
        setBackendUp(true);
      } catch {
        setBackendUp(false);
      }
    };
    poll();
    const id = setInterval(poll, 15000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium shadow-lg backdrop-blur-sm border ${
            !backendUp
              ? "border-red-500/30 bg-red-950/60 text-red-300"
              : status?.live
              ? "border-green-500/30 bg-green-950/60 text-green-300"
              : "border-white/10 bg-black/60 text-white/50"
          }`}
        >
          {!backendUp ? (
            <>
              <WifiOff className="h-3 w-3" />
              <span>Backend offline</span>
            </>
          ) : status?.live ? (
            <>
              <motion.div
                animate={{ scale: [1, 1.4, 1] }}
                transition={{ repeat: Infinity, duration: 1 }}
              >
                <Radio className="h-3 w-3 text-green-400" />
              </motion.div>
              <span>LIVE</span>
            </>
          ) : (
            <>
              <Wifi className="h-3 w-3" />
              <span>Connected</span>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
