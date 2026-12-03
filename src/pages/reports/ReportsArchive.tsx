import { useStore } from "../../lib/useStore";
import { useAutoSubmit } from "../../lib/autoSubmit";
import { currentMonth } from "../../lib/format";
import type { Report } from "../../types";

export default function Reminders() {
  const auto = useAutoSubmit();
  const [reports] = useStore<Report[]>("reports", []);
  return (
    <div className="space-y-4">
      <h1 className="page-title">Arifa na Ukumbusho (FR-E2)</h1>
      <div className="card">
        <div className="text-sm">Mwezi unaolengwa: <b>{auto?.month ?? currentMonth()}</b></div>
        <div className="text-sm">Tarehe 5: Funga mwezi</div>
        <div className="text-sm">Tarehe 10: Tuma Amana SEC</div>
        <div className={`mt-3 p-2 rounded text-sm ${auto?.overdue ? "bg-red-100 text-red-700" : auto?.submitted ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}`}>
          {auto?.message ?? "Inakagua..."}
        </div>
      </div>
      <div className="card">
        <div className="font-semibold mb-2">Ripoti zote</div>
        {reports.map((r) => (
          <div key={r.id} className="text-sm border-t py-1 flex justify-between">
            <span>{r.type} · {r.month}</span>
            <span>{r.submitted ? "✓" : "✗"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}