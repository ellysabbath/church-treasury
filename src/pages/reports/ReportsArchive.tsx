import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { money } from "../../lib/format";
import type { Report } from "../../types";

export default function ReportsArchive() {
  const [church] = useActiveChurch();
  const [all] = useStore<Report[]>("reports", []);
  const list = all.filter((r) => r.churchId === church.id);

  return (
    <div className="space-y-4">
      <h1 className="page-title">Reports Archive — {church.name}</h1>
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Aina</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Mwezi</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Kiasi</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Ilitumwa</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Hali</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((r) => (
              <tr key={r.id} className="hover:bg-brand-50/50">
                <td className="p-3">{r.type}</td>
                <td className="p-3">{r.month}</td>
                <td className="p-3 text-right">{money(r.payload?.total ?? 0)}</td>
                <td className="p-3">{r.submittedAt?.slice(0, 10) ?? "—"}</td>
                <td className="p-3">{r.submitted ? "Imewasilishwa" : "Haijawasilishwa"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}