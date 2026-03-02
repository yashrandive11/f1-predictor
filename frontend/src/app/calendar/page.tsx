"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import RaceCard from "@/components/RaceCard";
import { fetchJSON, CalendarResponse } from "@/lib/api";

export default function CalendarPage() {
  const [calendar, setCalendar] = useState<CalendarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchJSON<CalendarResponse>("/api/calendar")
      .then(setCalendar)
      .catch(() => setCalendar(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h1 className="text-3xl font-bold text-white">2026 Season Calendar</h1>
        <p className="text-white/50 mt-1">All {calendar?.races.length ?? 24} races — click a round for predictions</p>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-white/5" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {calendar?.races.map((race, i) => (
            <motion.div
              key={race.round}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <RaceCard
                race={race}
                isCurrent={race.round === calendar.current_round}
                onClick={() => router.push(`/?round=${race.round}`)}
              />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
