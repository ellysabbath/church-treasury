import { Link } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { ACCOUNTS } from "../../lib/accounts";
import { deptBalance } from "../../lib/compute";
import { money, currentMonth } from "../../lib/format";
import type { SabbathEntry, Expense, BudgetTransfer } from "../../types";

export default function AccountsOverview() {
  const [church] = useActiveChurch();
  const [allEntries] = useStore<SabbathEntry[]>("entries", []);
  const [allExpenses] = useStore<Expense[]>("expenses", []);
  const [allTransfers] = useStore<BudgetTransfer[]>("transfers", []);
  const entries = allEntries.filter((e) => e.churchId === church.id);
  const expenses = allExpenses.filter((e) => e.churchId === church.id);
  const transfers = allTransfers.filter((e) => e.churchId === church.id);
  const m = currentMonth();

  return (
    <div className="space-y-4">
      <h1 className="page-title">Akaunti 21 za Kanisa — {church.name} ({m})</h1>
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">#</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Akaunti</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Mapato</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Matumizi</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Salio</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ACCOUNTS.map((a, i) => {
              const b = deptBalance(a, m, entries, expenses, 0, transfers);
              return (
                <tr key={a.id} className="hover:bg-brand-50/50">
                  <td className="p-3">{i + 1}</td>
                  <td className="p-3">{a.name}</td>
                  <td className="p-3 text-right text-emerald-700">{money(b.income)}</td>
                  <td className="p-3 text-right text-red-700">{money(b.spent)}</td>
                  <td className="p-3 text-right font-semibold">{money(b.closing)}</td>
                  <td className="p-3">
                    <Link className="btn" to={`/church/${a.id}`}>Fungua</Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}