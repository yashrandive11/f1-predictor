"use client";
import { motion } from "framer-motion";
import { Trophy, TrendingUp } from "lucide-react";
import { Prediction } from "@/lib/api";
import { CONSTRUCTOR_COLORS, CONSTRUCTOR_NAMES, DRIVER_NAMES } from "@/lib/constants";

interface Props {
  prediction: Prediction;
  rank: number;
}

export default function PredictionCard({ prediction, rank }: Props) {
  const color = CONSTRUCTOR_COLORS[prediction.constructor_id] || "#888";
  const pct = (prediction.win_probability * 100).toFixed(1);
  const name = DRIVER_NAMES[prediction.driver_id] || prediction.driver_id.replace(/_/g, " ");
  const team = CONSTRUCTOR_NAMES[prediction.constructor_id] || prediction.constructor_id;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: rank * 0.05 }}
      className="relative flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm hover:bg-white/10 transition-colors"
    >
      <div
        className="absolute left-0 top-0 h-full w-1 rounded-l-xl"
        style={{ backgroundColor: color }}
      />
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-lg font-bold text-white">
        {rank === 1 ? <Trophy className="h-5 w-5 text-yellow-400" /> : rank}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span
            className="rounded px-1.5 py-0.5 text-xs font-bold"
            style={{ backgroundColor: color + "33", color }}
          >
            {prediction.driver_code}
          </span>
          <span className="text-sm font-semibold text-white truncate">{name}</span>
        </div>
        <p className="text-xs text-white/50 mt-0.5">{team}</p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className="text-lg font-bold text-white">{pct}%</span>
        <div className="flex items-center gap-1 text-xs text-white/50">
          <TrendingUp className="h-3 w-3" />
          <span>win prob</span>
        </div>
      </div>
      <div className="ml-2 w-20">
        <div className="h-2 w-full rounded-full bg-white/10">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(parseFloat(pct) * 3.5, 100)}%` }}
            transition={{ delay: rank * 0.05 + 0.3, duration: 0.6 }}
            className="h-full rounded-full"
            style={{ backgroundColor: color }}
          />
        </div>
      </div>
    </motion.div>
  );
}
