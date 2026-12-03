import { useParams } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { ACCOUNTS } from "../../lib/accounts";
import { deptBalance } from "../../lib/compute";
import { money, currentMonth } from "../../lib/format";
import StatCard from "../../components/StatCard";
import type { SabbathEntry, Expense, BudgetTransfer } from "../../types";

export default function AccountDetail() {
  const { id } = useParams();
  const [church] = useActiveChurch();
  const [allEntries] = useStore<SabbathEntry[]>("entries", []);
  const [allExpenses] = useStore<Expense[]>("expenses", []);
  const [allTransfers] = useStore<BudgetTransfer[]>("transfers", []);
  const a = ACCOUNTS.find((x) => x.id === id);

  if (!a) return <div className="card">Akaunti haipo.</div>;

  const entries = allEntries.filter((e) => e.churchId === church.id);
  const expenses = allExpenses.filter((e) => e.churchId === church.id);
  const transfers = allTransfers.filter((e) => e.churchId === church.id);
  const m = currentMonth();
  const b = deptBalance(a, m, entries, expenses, 0, transfers);
  const expList = expenses.filter((x) => x.departmentId === a.id && x.month === m);

  return (
    <div className="space-y-4">
      <h1 className="page-title">{a.name}</h1>
      <p className="text-slate-600 text-sm">{a.description} · {church.name}</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Mapato" value={money(b.income)} tone="green" />
        <StatCard label="Matumizi" value={money(b.spent)} tone="red" />
        <StatCard label="Salio" value={money(b.closing)} />
        <StatCard label="Mwezi" value={m} />
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Tarehe</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Kiasi</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Sababu</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Vocha</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {expList.map((x) => (
              <tr key={x.id} className="hover:bg-brand-50/50">
                <td className="p-3">{x.date}</td>
                <td className="p-3 text-right">{money(x.amount)}</td>
                <td className="p-3">{x.reason}</td>
                <td className="p-3">{x.voucherNo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}