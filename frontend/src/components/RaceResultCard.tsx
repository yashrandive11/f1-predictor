import type { RaceResult, Driver } from "@/lib/types";
import { getTeamColor } from "@/lib/teamColors";

interface Props {
  result: RaceResult;
  drivers: Driver[];
}

const PODIUM_LABELS = ["P1", "P2", "P3"];
const PODIUM_COLORS = ["#FFD700", "#C0C0C0", "#CD7F32"];

export default function RaceResultCard({ result, drivers }: Props) {
  const podium = result.results
    .filter((r) => r.position <= 3)
    .sort((a, b) => a.position - b.position);

  const getDriver = (driver_id: string) =>
    drivers.find((d) => d.driver_id === driver_id);

  return (
    <div className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-4 shrink-0 w-[200px]">
      <span className="inline-block px-2 py-0.5 rounded-full bg-white/10 text-white/40 text-xs font-mono mb-1">
        R{result.round}
      </span>
      <div className="text-white font-black tracking-tight text-sm leading-tight mb-1">
        {result.name ?? result.circuit_id.replace(/_/g, " ")}
      </div>
      <div className="text-white/30 text-xs mb-3">
        {result.date
          ? new Date(result.date).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })
          : ""}
      </div>
      <div className="space-y-1.5">
        {podium.map((p, i) => {
          const driver = getDriver(p.driver_id);
          const teamColor = p.constructor_id
            ? getTeamColor(p.constructor_id)
            : driver
            ? getTeamColor(driver.constructor_id)
            : "#ffffff";
          const code = driver
            ? driver.driver_code
            : p.driver_id.split("_").pop()?.toUpperCase() ?? "???";
          return (
            <div key={p.position} className="flex items-center gap-2">
              <span
                className="text-xs font-bold font-mono w-5 shrink-0"
                style={{ color: PODIUM_COLORS[p.position - 1] }}
              >
                {PODIUM_LABELS[p.position - 1]}
              </span>
              <div
                className="w-1 h-4 rounded-full shrink-0"
                style={{ backgroundColor: teamColor }}
              />
              <span className="text-white text-xs font-mono">{code}</span>
            </div>
          );
        })}
        {podium.length === 0 && (
          <div className="text-white/30 text-xs">No results recorded</div>
        )}
      </div>
    </div>
  );
}
