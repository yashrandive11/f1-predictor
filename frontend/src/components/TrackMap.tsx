"use client";
import { useEffect, useState, useRef } from "react";
import { fetchJSON } from "@/lib/api";
import { getTeamColor } from "@/lib/teamColors";
import DriverDot from "./DriverDot";
import type { TrackPath, CarPosition, Prediction, Driver } from "@/lib/types";

interface TooltipData {
  driverNumber: number;
  x: number;
  y: number;
}

interface Props {
  circuitId: string | undefined;
  positions: Map<number, CarPosition>;
  drivers: Driver[];
  predictions: Prediction[];
  isLive: boolean;
}

export default function TrackMap({ circuitId, positions, drivers, predictions, isLive }: Props) {
  const [trackPath, setTrackPath] = useState<TrackPath | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [svgSize, setSvgSize] = useState({ w: 800, h: 600 });

  useEffect(() => {
    if (!circuitId) return;
    setLoadError(false);
    fetchJSON<TrackPath>(`/api/tracks/${circuitId}`)
      .then(setTrackPath)
      .catch(() => setLoadError(true));
  }, [circuitId]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      setSvgSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleHover = (driverNumber: number | null, cx: number, cy: number) => {
    setTooltip(driverNumber ? { driverNumber, x: cx, y: cy } : null);
  };

  const trackPoints = trackPath?.points ?? [];
  const polylineStr = trackPoints
    .map(([x, y]) => `${x * svgSize.w},${y * svgSize.h}`)
    .join(" ");

  const tooltipDriver = tooltip
    ? drivers.find((d) => d.number === tooltip.driverNumber)
    : null;
  const tooltipPred = tooltipDriver
    ? predictions.find((p) => p.driver_id === tooltipDriver.driver_id)
    : null;

  return (
    <div ref={containerRef} className="relative w-full h-full">
      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center text-white/40 text-sm">
          Track data unavailable for this circuit
        </div>
      )}

      <svg
        width={svgSize.w}
        height={svgSize.h}
        className="w-full h-full"
        style={{ opacity: isLive ? 1 : 0.5 }}
      >
        {/* Track base layer */}
        {trackPoints.length > 0 && (
          <polyline
            points={polylineStr}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={14}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {/* Track surface layer */}
        {trackPoints.length > 0 && (
          <polyline
            points={polylineStr}
            fill="none"
            stroke="rgba(255,255,255,0.20)"
            strokeWidth={8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Driver dots */}
        {drivers.map((driver) => {
          const pos = positions.get(driver.number);
          if (!pos) return null;
          return (
            <DriverDot
              key={driver.number}
              driverNumber={driver.number}
              driverCode={driver.driver_code}
              constructorId={driver.constructor_id}
              color={getTeamColor(driver.constructor_id)}
              cx={pos.x * svgSize.w}
              cy={pos.y * svgSize.h}
              isLive={isLive}
              prediction={predictions.find((p) => p.driver_id === driver.driver_id)}
              onHover={handleHover}
            />
          );
        })}
      </svg>

      {/* Hover tooltip */}
      {tooltip && tooltipDriver && (
        <div
          className="absolute z-20 pointer-events-none bg-black/80 backdrop-blur-sm border border-white/10 rounded-lg px-3 py-2 text-xs text-white min-w-[140px]"
          style={{
            left: Math.min(tooltip.x + 16, svgSize.w - 160),
            top: Math.max(tooltip.y - 60, 8),
          }}
        >
          <div className="font-black tracking-tight text-sm">{tooltipDriver.driver_code}</div>
          <div className="text-white/50">{tooltipDriver.driver_id.replace(/_/g, " ")}</div>
          {tooltipPred && (
            <>
              <div className="mt-1 text-white/70 font-mono">P{tooltipPred.predicted_position}</div>
              <div className="text-white/70 font-mono">
                {(tooltipPred.win_probability * 100).toFixed(1)}% win
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
