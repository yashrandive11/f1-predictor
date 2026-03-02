"use client";
import { motion } from "framer-motion";
import { BarChart3, Target, Activity, Database } from "lucide-react";
import { Metrics } from "@/lib/api";

interface Props {
  metrics: Metrics;
}

function Stat({ label, value, icon: Icon, color }: {
  label: string; value: string; icon: React.ComponentType<{ className?: string }>; color: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-white/10 bg-white/5 p-4">
      <div className={`flex items-center gap-2 text-xs font-medium ${color}`}>
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
    </div>
  );
}

export default function MetricsPanel({ metrics }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid grid-cols-2 gap-3 sm:grid-cols-4"
    >
      <Stat
        label="Winner Accuracy"
        value={`${(metrics.winner_accuracy_cv * 100).toFixed(1)}%`}
        icon={Target}
        color="text-green-400"
      />
      <Stat
        label="ROC AUC"
        value={metrics.roc_auc.toFixed(4)}
        icon={BarChart3}
        color="text-blue-400"
      />
      <Stat
        label="Brier Score"
        value={metrics.brier_score.toFixed(4)}
        icon={Activity}
        color="text-purple-400"
      />
      <Stat
        label="Training Samples"
        value={metrics.n_samples.toLocaleString()}
        icon={Database}
        color="text-orange-400"
      />
    </motion.div>
  );
}
