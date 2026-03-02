"use client";
import { motion } from "framer-motion";
import { Calendar, MapPin, CheckCircle, Circle, Clock } from "lucide-react";
import { Race } from "@/lib/api";
import { FLAG_EMOJI } from "@/lib/constants";

interface Props {
  race: Race;
  isCurrent?: boolean;
  onClick?: () => void;
}

export default function RaceCard({ race, isCurrent, onClick }: Props) {
  const flag = FLAG_EMOJI[race.country] || "";
  const date = new Date(race.date);
  const formatted = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  const statusIcon =
    race.status === "completed" ? (
      <CheckCircle className="h-4 w-4 text-green-400" />
    ) : race.status === "current" || isCurrent ? (
      <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 1.5 }}>
        <Clock className="h-4 w-4 text-yellow-400" />
      </motion.div>
    ) : (
      <Circle className="h-4 w-4 text-white/30" />
    );

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`w-full text-left rounded-xl border p-3 transition-colors ${
        isCurrent || race.status === "current"
          ? "border-yellow-500/40 bg-yellow-950/20"
          : race.status === "completed"
          ? "border-green-500/20 bg-green-950/10"
          : "border-white/10 bg-white/5 hover:bg-white/10"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-sm">{flag}</span>
            <span className="text-xs text-white/50">Round {race.round}</span>
          </div>
          <p className="text-sm font-semibold text-white truncate">{race.name}</p>
          <div className="flex items-center gap-1 mt-1 text-xs text-white/40">
            <MapPin className="h-3 w-3" />
            <span className="truncate">{race.location}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          {statusIcon}
          <div className="flex items-center gap-1 text-xs text-white/40">
            <Calendar className="h-3 w-3" />
            <span>{formatted}</span>
          </div>
        </div>
      </div>
    </motion.button>
  );
}
