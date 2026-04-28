"use client";
import { motion, AnimatePresence } from "framer-motion";
import { getTeamColor } from "@/lib/teamColors";
import type { Prediction } from "@/lib/types";

interface Props {
  predictions: Prediction[];
}

export default function PredictionsPanel({ predictions }: Props) {
  return (
    <aside className="flex flex-col h-full p-4 gap-3 overflow-y-auto border-l border-white/10">
      <div className="text-white/40 text-xs uppercase tracking-widest">Win Probability</div>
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
              <div className="flex-1 min-w-0">
                <div className="text-white text-xs font-mono font-bold">{p.driver_code}</div>
                <div className="text-white/30 text-xs truncate">{p.constructor_id.replace(/_/g, " ")}</div>
              </div>
              <span className="text-white/60 text-xs font-mono shrink-0">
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
