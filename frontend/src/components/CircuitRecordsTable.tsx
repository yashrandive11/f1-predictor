import type { CircuitRecord } from "@/lib/types";

interface Props {
  records: Record<string, CircuitRecord>;
  currentCircuitId?: string;
}

export default function CircuitRecordsTable({ records, currentCircuitId }: Props) {
  const entries = Object.entries(records).sort(([, a], [, b]) =>
    a.name.localeCompare(b.name)
  );

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-white/30 uppercase tracking-widest border-b border-white/10">
            <th className="text-left py-2 pr-6 font-normal">Circuit</th>
            <th className="text-left py-2 pr-6 font-normal">Record Holder</th>
            <th className="text-right py-2 pr-6 font-normal">Time</th>
            <th className="text-right py-2 font-normal">Year</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([circuitId, rec]) => (
            <tr
              key={circuitId}
              className={`border-b border-white/5 transition-colors ${
                circuitId === currentCircuitId
                  ? "bg-white/10"
                  : "hover:bg-white/5"
              }`}
            >
              <td className="py-2 pr-6 text-white/80">
                {rec.name}
                {circuitId === currentCircuitId && (
                  <span className="ml-2 text-white/40 bg-white/10 px-1.5 py-0.5 rounded text-xs">
                    Next
                  </span>
                )}
              </td>
              <td className="py-2 pr-6 text-white/50">{rec.driver}</td>
              <td className="py-2 pr-6 text-right font-mono text-white">{rec.time}</td>
              <td className="py-2 text-right font-mono text-white/40">{rec.year}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
