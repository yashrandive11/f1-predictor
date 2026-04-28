"use client";

import { useState, useEffect } from "react";
import Header from "@/components/Header";
import StandingsTable from "@/components/StandingsTable";
import RaceResultCard from "@/components/RaceResultCard";
import CircuitRecordsTable from "@/components/CircuitRecordsTable";
import type {
  DriverStat, DriverStatsResponse,
  RaceResult, RaceResultsResponse,
  CircuitRecord, CircuitRecordsResponse,
  Driver, Race, PredictionsResponse,
} from "@/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function StatsPage() {
  const [standings, setStandings] = useState<DriverStat[]>([]);
  const [raceResults, setRaceResults] = useState<RaceResult[]>([]);
  const [records, setRecords] = useState<Record<string, CircuitRecord>>({});
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [race, setRace] = useState<Race | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/api/stats/drivers`).then(r => r.json() as Promise<DriverStatsResponse>),
      fetch(`${API_BASE}/api/stats/race-results`).then(r => r.json() as Promise<RaceResultsResponse>),
      fetch(`${API_BASE}/api/stats/circuit-records`).then(r => r.json() as Promise<CircuitRecordsResponse>),
      fetch(`${API_BASE}/api/drivers`).then(r => r.json() as Promise<{ drivers: Driver[] }>),
      fetch(`${API_BASE}/api/predictions`).then(r => r.json() as Promise<PredictionsResponse>),
    ]).then(([driverStats, raceRes, circuitRes, driversRes, predictionsRes]) => {
      setStandings(driverStats.standings);
      setRaceResults(raceRes.results);
      setRecords(circuitRes.records);
      setDrivers(driversRes.drivers);
      setRace(predictionsRes.race);
    }).catch(() => {
      setError("Failed to load stats. Please try again.");
    }).finally(() => {
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="bg-[#080808] min-h-screen text-white flex items-center justify-center">
        <p className="text-white/30 text-sm">Loading stats...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#080808] min-h-screen text-white flex items-center justify-center">
        <p className="text-red-400/70 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="bg-[#080808] min-h-screen text-white">
      <Header race={race} />
      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        <section>
          <h2 className="text-white/60 text-xs uppercase tracking-widest mb-3">Championship Standings</h2>
          <StandingsTable standings={standings} drivers={drivers} />
        </section>

        <section>
          <h2 className="text-white/60 text-xs uppercase tracking-widest mb-3">Race Results</h2>
          {raceResults.length === 0
            ? <p className="text-white/30 text-sm">Season results will appear here after each race</p>
            : <div className="flex gap-4 overflow-x-auto pb-2">
                {raceResults.map(r => <RaceResultCard key={r.round} result={r} drivers={drivers} />)}
              </div>
          }
        </section>

        <section>
          <h2 className="text-white/60 text-xs uppercase tracking-widest mb-3">Circuit Records</h2>
          <CircuitRecordsTable records={records} currentCircuitId={race?.circuit_id} />
        </section>
      </main>
    </div>
  );
}
