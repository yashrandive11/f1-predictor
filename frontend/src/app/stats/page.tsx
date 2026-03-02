"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { fetchJSON, HealthResponse } from "@/lib/api";
import MetricsPanel from "@/components/MetricsPanel";
import { BookOpen } from "lucide-react";

export default function StatsPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJSON<HealthResponse>("/api/health")
      .then(setHealth)
      .catch(() => setHealth(null))
      .finally(() => setLoading(false));
  }, []);

  const backtests = [
    { year: 2022, correct: 19, total: 22, accuracy: 86.4 },
    { year: 2023, correct: 16, total: 22, accuracy: 72.7 },
    { year: 2024, correct: 12, total: 24, accuracy: 50.0 },
  ];

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h1 className="text-3xl font-bold text-white">Model Statistics</h1>
        <p className="text-white/50 mt-1">XGBoost trained on 2020-2024 F1 race data</p>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-white/5" />
          ))}
        </div>
      ) : health?.metrics ? (
        <MetricsPanel metrics={health.metrics} />
      ) : (
        <div className="rounded-xl border border-yellow-500/30 bg-yellow-950/20 p-4 text-yellow-300 text-sm">
          Backend offline — metrics unavailable
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-xl border border-white/10 bg-white/5 p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-white">
          <BookOpen className="h-5 w-5 text-blue-400" />
          <h2 className="text-lg font-semibold">Backtest Results</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-white/40 border-b border-white/10">
                <th className="text-left py-2">Season</th>
                <th className="text-right py-2">Correct Winners</th>
                <th className="text-right py-2">Total Races</th>
                <th className="text-right py-2">Accuracy</th>
              </tr>
            </thead>
            <tbody>
              {backtests.map((b) => (
                <tr key={b.year} className="border-b border-white/5">
                  <td className="py-3 font-medium text-white">{b.year}</td>
                  <td className="py-3 text-right text-white/70">{b.correct}</td>
                  <td className="py-3 text-right text-white/70">{b.total}</td>
                  <td className="py-3 text-right">
                    <span
                      className={`font-bold ${
                        b.accuracy >= 80 ? "text-green-400" :
                        b.accuracy >= 60 ? "text-yellow-400" : "text-red-400"
                      }`}
                    >
                      {b.accuracy}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-white/30">
          Baseline random accuracy: ~5% (1/20 drivers). Model significantly outperforms random guessing.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="rounded-xl border border-white/10 bg-white/5 p-6 space-y-4"
      >
        <h2 className="text-lg font-semibold text-white">Feature Engineering</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-white/60">
          {[
            "Grid / qualifying position",
            "Qualifying gap to pole (seconds)",
            "Recent form (last 5 races avg finish)",
            "Circuit historical average",
            "Previous season driver championship pos.",
            "Previous season constructor pos.",
            "DNF rate (last 10 races)",
            "Sprint qualifying position (normalized)",
            "Practice session delta (normalized)",
            "Driver encoding",
            "Constructor encoding",
            "Circuit encoding",
          ].map((f) => (
            <div key={f} className="flex items-center gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-blue-400 shrink-0" />
              {f}
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
