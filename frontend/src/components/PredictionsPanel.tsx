"use client";
import { motion, AnimatePresence } from "framer-motion";
import { getTeamColor } from "@/lib/teamColors";
import type { Prediction } from "@/lib/types";

interface Props {
  predictions: Prediction[];
}

export default function PredictionsPanel({ predictions }: Props) {
  return (
    <aside className="flex flex-col h-full p-4 gap-3 overflow-y-auto border-l border-white/10 bg-[#080808]">
      <div className="text-white/40 text-xs uppercase tracking-widest">Win Probability</div>
      <div className="space-y-1.5">
        <AnimatePresence>
          {predictions.map((p, i) => {
            const teamColor = getTeamColor(p.constructor_id);
            return (
              <motion.div
                key={p.driver_id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white/5 backdrop-blur-sm rounded-lg border border-white/10 p-2.5"
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-white/40 font-mono text-xs font-bold bg-white/10 rounded w-5 h-5 flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <div
                    className="w-1 h-5 rounded-full shrink-0"
                    style={{ backgroundColor: teamColor }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-xs font-mono font-bold">{p.driver_code}</div>
                    <div className="text-white/30 text-xs truncate">
                      {p.constructor_id.replace(/_/g, " ")}
                    </div>
                  </div>
                  <span className="text-white/60 text-xs font-mono shrink-0">
                    {(p.win_probability * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="w-full h-1 bg-white/10 rounded-full">
                  <div
                    className="h-1 rounded-full transition-all duration-500"
                    style={{
                      width: `${p.win_probability * 100}%`,
                      backgroundColor: teamColor,
                    }}
                  />
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {predictions.length === 0 && (
          <div className="text-white/30 text-xs text-center py-4">No predictions available</div>
        )}
      </div>
    </aside>
  );
}
