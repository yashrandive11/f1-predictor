import type { DriverStat, Driver } from "@/lib/types";
import { getTeamColor } from "@/lib/teamColors";

function toDisplayName(driverId: string): string {
  return driverId.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

interface Props {
  standings: DriverStat[];
  drivers: Driver[];
}

const POSITION_ACCENT: Record<number, string> = {
  1: "#FFD700",
  2: "#C0C0C0",
  3: "#CD7F32",
};

export default function StandingsTable({ standings, drivers }: Props) {
  if (standings.length === 0) {
    return (
      <div className="text-white/30 text-sm text-center py-8">
        No completed races this season yet
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-white/30 uppercase tracking-widest border-b border-white/10">
            <th className="text-left py-2 pr-4 pl-3 font-normal">#</th>
            <th className="text-left py-2 pr-4 font-normal">Driver</th>
            <th className="text-right py-2 pr-4 font-normal">PTS</th>
            <th className="text-right py-2 pr-4 font-normal">Wins</th>
            <th className="text-right py-2 pr-4 font-normal">POD</th>
            <th className="text-right py-2 font-normal">Races</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((s, i) => {
            const pos = i + 1;
            const accent = POSITION_ACCENT[pos];
            const driver = drivers.find((d) => d.driver_id === s.driver_id);
            const teamColor = driver ? getTeamColor(driver.constructor_id) : "#ffffff";
            const displayCode = driver
              ? driver.driver_code
              : s.driver_id.split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

            return (
              <tr
                key={s.driver_id}
                className="border-b border-white/5 hover:bg-white/5 transition-colors"
                style={accent ? { borderLeft: `2px solid ${accent}` } : { borderLeft: "2px solid transparent" }}
              >
                <td
                  className="py-2 pr-4 pl-3 font-mono font-bold"
                  style={{ color: accent ?? "rgba(255,255,255,0.4)" }}
                >
                  {pos}
                </td>
                <td className="py-2 pr-4">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: teamColor }}
                    />
                    <div>
                      <span className="font-mono font-bold text-white">{displayCode}</span>
                      <div className="text-white/40 text-xs">{toDisplayName(s.driver_id)}</div>
                    </div>
                  </div>
                </td>
                <td className="py-2 pr-4 text-right font-mono font-bold text-white">{s.points}</td>
                <td className="py-2 pr-4 text-right font-mono text-white/60">{s.wins}</td>
                <td className="py-2 pr-4 text-right font-mono text-white/60">{s.podiums}</td>
                <td className="py-2 text-right font-mono text-white/40">{s.races}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
