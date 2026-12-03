import { useStore } from "../../lib/useStore";
import { ACCOUNTS } from "../../lib/accounts";
import { budgetStatus } from "../../lib/compute";
import { money } from "../../lib/format";
import Table from "../../components/Table";
import type { Budget, Expense } from "../../types";

export default function BudgetTracking() {
  const [budgets] = useStore<Budget>("budgets", {});
  const [expenses] = useStore<Expense[]>("expenses", []);
  const year = String(new Date().getFullYear());
  const b = budgets[year] ?? {};
  return (
    <div className="space-y-4">
      <h1 className="page-title">Ufuatiliaji wa Bajeti — {year}</h1>
      <Table head={["Idara", "Bajeti", "Matumizi", "Salio", "Hali"]}>
        {ACCOUNTS.filter((a) => !a.isAutoSadaka).map((a) => {
          const spent = expenses.filter((e) => e.departmentId === a.id && e.date.startsWith(year)).reduce((s,x)=>s+x.amount,0);
          const st = budgetStatus(spent, b[a.id] ?? 0);
          return (
            <tr key={a.id} className="border-t">
              <td className="p-2">{a.name}</td>
              <td className="p-2">{money(b[a.id] ?? 0)}</td>
              <td className="p-2">{money(spent)}</td>
              <td className="p-2">{money((b[a.id] ?? 0) - spent)}</td>
              <td className="p-2">{st.label} — {st.pct.toFixed(1)}%</td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}