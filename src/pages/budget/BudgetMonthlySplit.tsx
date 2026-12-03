import { useStore } from "../../lib/useStore";
import { ACCOUNTS } from "../../lib/accounts";
import { money } from "../../lib/format";
import type { Budget } from "../../types";

export default function BudgetMonthlySplit() {
  const [budgets] = useStore<Budget>("budgets", {});
  const year = String(new Date().getFullYear());
  const b = budgets[year] ?? {};

  return (
    <div className="space-y-4">
      <h1 className="page-title">Mgawanyo wa Miezi — {year}</h1>
      <p className="text-sm text-slate-600">Fomula: Bajeti ya Mwaka ÷ 12</p>
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Idara</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Mwaka</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Kwa Mwezi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ACCOUNTS.filter((a) => !a.isAutoSadaka).map((a) => (
              <tr key={a.id} className="hover:bg-brand-50/50">
                <td className="p-3">{a.name}</td>
                <td className="p-3 text-right">{money(b[a.id] ?? 0)}</td>
                <td className="p-3 text-right">{money((b[a.id] ?? 0) / 12)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}