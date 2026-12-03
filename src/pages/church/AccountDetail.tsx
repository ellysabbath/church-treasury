import { useParams } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { ACCOUNTS } from "../../lib/accounts";
import { deptBalance } from "../../lib/compute";
import { money, currentMonth } from "../../lib/format";
import Table from "../../components/Table";
import StatCard from "../../components/StatCard";
import type { SabbathEntry, Expense, BudgetTransfer } from "../../types";

export default function AccountDetail() {
  const { id } = useParams();
  const a = ACCOUNTS.find((x) => x.id === id);
  const [entries] = useStore<SabbathEntry[]>("entries", []);
  const [expenses] = useStore<Expense[]>("expenses", []);
  const [transfers] = useStore<BudgetTransfer[]>("transfers", []);
  if (!a) return <div className="card">Akaunti haipo.</div>;
  const m = currentMonth();
  const b = deptBalance(a, m, entries, expenses, 0, transfers);
  const expList = expenses.filter((x) => x.departmentId === a.id && x.month === m);
  return (
    <div className="space-y-4">
      <h1 className="page-title">{a.name}</h1>
      <p className="text-slate-600 text-sm">{a.description}</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Mapato" value={money(b.income)} tone="green" />
        <StatCard label="Matumizi" value={money(b.spent)} tone="red" />
        <StatCard label="Salio" value={money(b.closing)} />
        <StatCard label="Mwezi" value={m} />
      </div>
      <Table head={["Tarehe", "Kiasi", "Sababu", "Vocha"]}>
        {expList.map((x) => (
          <tr key={x.id} className="border-t">
            <td className="p-2">{x.date}</td>
            <td className="p-2">{money(x.amount)}</td>
            <td className="p-2">{x.reason}</td>
            <td className="p-2">{x.voucherNo}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}