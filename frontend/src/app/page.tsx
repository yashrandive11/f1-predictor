"use client";
import { useEffect, useState, useCallback } from "react";
import { fetchJSON } from "@/lib/api";
import { useLiveStream } from "@/hooks/useLiveStream";
import { useWeekend } from "@/hooks/useWeekend";
import Header from "@/components/Header";
import TrackMap from "@/components/TrackMap";
import SessionPanel from "@/components/SessionPanel";
import PredictionsPanel from "@/components/PredictionsPanel";
import CountdownTimer from "@/components/CountdownTimer";
import type { Driver, LivePositionsResponse, CarPosition, Prediction, PredictionsResponse } from "@/lib/types";

export default function DockPage() {
  const { positions: ssePositions, sessionState, isLive, isConnected } = useLiveStream();
  const { race, sessions, nextSession } = useWeekend();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [seedPositions, setSeedPositions] = useState<Map<number, CarPosition>>(new Map());
  const [predictions, setPredictions] = useState<Prediction[]>([]);

  const positions: Map<number, CarPosition> = ssePositions.size > 0 ? ssePositions : seedPositions;

  useEffect(() => {
    fetchJSON<{ drivers: Driver[] }>("/api/drivers")
      .then((r) => setDrivers(r.drivers))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchJSON<LivePositionsResponse>("/api/live/positions")
      .then((r) => {
        const m = new Map<number, CarPosition>();
        r.positions.forEach((p) => m.set(p.driver_number, p));
        setSeedPositions(m);
      })
      .catch(() => {});
  }, []);

  const loadPredictions = useCallback(async () => {
    try {
      const r = await fetchJSON<PredictionsResponse>("/api/predictions");
      setPredictions(r.predictions ?? []);
    } catch {}
  }, []);

  useEffect(() => {
    loadPredictions();
    const id = setInterval(loadPredictions, 15_000);
    return () => clearInterval(id);
  }, [loadPredictions]);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#080808]">
      <Header race={race} isLive={isLive} isConnected={isConnected} />

      <div className="flex flex-1 overflow-hidden">
        <div className="w-[20%] min-w-[200px] max-w-[280px] h-full shrink-0">
          <SessionPanel
            race={race}
            sessions={sessions}
            sessionState={sessionState}
            isLive={isLive}
            isConnected={isConnected}
          />
        </div>

        <div className="flex-1 relative h-full overflow-hidden">
          <TrackMap
            circuitId={race?.circuit_id}
            positions={positions}
            drivers={drivers}
            predictions={predictions}
            isLive={isLive}
          />
          {!isLive && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <CountdownTimer nextSession={nextSession} circuitName={race?.name} />
            </div>
          )}
        </div>

        <div className="w-[20%] min-w-[200px] max-w-[280px] h-full shrink-0">
          <PredictionsPanel predictions={predictions} />
        </div>
      </div>
    </div>
  );
}
