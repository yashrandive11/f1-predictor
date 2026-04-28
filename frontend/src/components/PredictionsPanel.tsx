"use client";
import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { fetchJSON } from "@/lib/api";
import { getTeamColor } from "@/lib/teamColors";
import type { PredictionsResponse, Prediction } from "@/lib/types";

const POLL_MS = 15_000;

export default function PredictionsPanel() {
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [stale, setStale] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchJSON<PredictionsResponse>("/api/predictions");
      setPredictions(res.predictions ?? []);
      setStale(false);
    } catch {
      setStale(true);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  return (
    <aside className="flex flex-col h-full p-4 gap-3 overflow-y-auto border-l border-white/10">
      <div className="flex items-center justify-between">
        <div className="text-white/40 text-xs uppercase tracking-widest">Win Probability</div>
        {stale && <span className="text-yellow-400 text-xs">Stale</span>}
      </div>
      <div className="space-y-1">
        <AnimatePresence>
          {predictions.map((p, i) => (
            <motion.div
              key={p.driver_id}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 py-1.5 rounded hover:bg-white/5 transition-colors"
            >
              <span className="text-white/30 text-xs w-4 text-right shrink-0">{i + 1}</span>
              <div
                className="w-1 h-6 rounded-full shrink-0"
                style={{ backgroundColor: getTeamColor(p.constructor_id) }}
              />
              <span className="text-white text-xs font-mono font-bold flex-1">{p.driver_code}</span>
              <span className="text-white/60 text-xs font-mono">
                {(p.win_probability * 100).toFixed(1)}%
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
        {predictions.length === 0 && (
          <div className="text-white/30 text-xs text-center py-4">No predictions available</div>
        )}
      </div>
    </aside>
  );
}
