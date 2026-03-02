"use client";
import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { RefreshCw, AlertCircle, Trophy, Calendar } from "lucide-react";
import PredictionCard from "@/components/PredictionCard";
import MetricsPanel from "@/components/MetricsPanel";
import { fetchJSON, PredictionsResponse, HealthResponse, MOCK_PREDICTIONS } from "@/lib/api";
import { FLAG_EMOJI } from "@/lib/constants";

export default function HomePage() {
  const [data, setData] = useState<PredictionsResponse | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [preds, h] = await Promise.all([
        fetchJSON<PredictionsResponse>("/api/predictions"),
        fetchJSON<HealthResponse>("/api/health"),
      ]);
      setData(preds);
      setHealth(h);
    } catch (e) {
      setError("Backend offline — showing demo predictions");
      setData({
        race: { round: 1, name: "Australian Grand Prix", circuit_id: "albert_park", location: "Melbourne, Australia", date: "2026-03-15", country: "AU" },
        phase: "pre_season",
        predictions: MOCK_PREDICTIONS as PredictionsResponse["predictions"],
        qualifying_results: [],
        live_session: null,
        last_updated: null,
      });
    } finally {
      setLoading(false);
      setLastRefresh(new Date());
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [load]);

  const predictions = data?.predictions || [];
  const race = data?.race;

  return (
    <div className="space-y-8">
      {/* Hero section */}
      <div className="space-y-2">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white">Race Predictions</h1>
            {race && (
              <p className="text-white/60 mt-1 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>{FLAG_EMOJI[race.country] || ""} {race.name}</span>
                <span className="text-white/30">•</span>
                <span>{new Date(race.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</span>
                {data?.live_session?.live && (
                  <span className="rounded-full bg-green-900/50 px-2 py-0.5 text-xs text-green-400 border border-green-500/30">LIVE</span>
                )}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-white/30">
              Updated {lastRefresh.toLocaleTimeString()}
            </span>
            <button
              onClick={load}
              className="flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm text-white/70 hover:bg-white/10 hover:text-white transition-colors"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </motion.div>

        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2 rounded-lg border border-yellow-500/30 bg-yellow-950/20 px-4 py-2 text-sm text-yellow-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </motion.div>
        )}
      </div>

      {/* Model metrics */}
      {health?.metrics && <MetricsPanel metrics={health.metrics} />}

      {/* Phase badge */}
      {data?.phase && (
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs text-white/60 capitalize">
            Phase: {data.phase.replace(/_/g, " ")}
          </span>
          {predictions.length > 0 && (
            <span className="text-xs text-white/30">{predictions.length} drivers ranked</span>
          )}
        </div>
      )}

      {/* Predictions list */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm text-white/50">
          <Trophy className="h-4 w-4 text-yellow-400" />
          <span>Winner Probability Ranking</span>
        </div>
        {loading && predictions.length === 0 ? (
          <div className="space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-white/5" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {predictions.map((p, i) => (
              <PredictionCard key={p.driver_id} prediction={p} rank={i + 1} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
