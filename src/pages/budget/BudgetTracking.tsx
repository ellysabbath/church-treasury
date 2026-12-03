import { useStore } from "../../lib/useStore";
import { ACCOUNTS } from "../../lib/accounts";
import { budgetStatus } from "../../lib/compute";
import { money } from "../../lib/format";
import type { Budget, Expense } from "../../types";

export default function BudgetTracking() {
  const [budgets] = useStore<Budget>("budgets", {});
  const [expenses] = useStore<Expense[]>("expenses", []);
  const year = String(new Date().getFullYear());
  const b = budgets[year] ?? {};

  return (
    <div className="space-y-4">
      <h1 className="page-title">Ufuatiliaji wa Bajeti — {year}</h1>
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Idara</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Bajeti</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Matumizi</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Salio</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Hali</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ACCOUNTS.filter((a) => !a.isAutoSadaka).map((a) => {
              const spent = expenses.filter((e) => e.departmentId === a.id && e.date.startsWith(year)).reduce((s, x) => s + x.amount, 0);
              const st = budgetStatus(spent, b[a.id] ?? 0);
              return (
                <tr key={a.id} className="hover:bg-brand-50/50">
                  <td className="p-3">{a.name}</td>
                  <td className="p-3 text-right">{money(b[a.id] ?? 0)}</td>
                  <td className="p-3 text-right">{money(spent)}</td>
                  <td className="p-3 text-right">{money((b[a.id] ?? 0) - spent)}</td>
                  <td className="p-3">{st.label} — {st.pct.toFixed(1)}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}