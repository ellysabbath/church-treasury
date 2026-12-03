import { useStore } from "../../lib/useStore";
import { ACCOUNTS } from "../../lib/accounts";
import { money } from "../../lib/format";
import Table from "../../components/Table";
import type { Budget } from "../../types";

export default function BudgetMonthlySplit() {
  const [budgets] = useStore<Budget>("budgets", {});
  const year = String(new Date().getFullYear());
  const b = budgets[year] ?? {};
  return (
    <div className="space-y-4">
      <h1 className="page-title">Mgawanyo wa Miezi — {year}</h1>
      <p className="text-sm text-slate-600">Fomula: Bajeti ya Mwaka ÷ 12</p>
      <Table head={["Idara", "Mwaka", "Kwa Mwezi"]}>
        {ACCOUNTS.filter((a) => !a.isAutoSadaka).map((a) => (
          <tr key={a.id} className="border-t">
            <td className="p-2">{a.name}</td>
            <td className="p-2">{money(b[a.id] ?? 0)}</td>
            <td className="p-2">{money((b[a.id] ?? 0) / 12)}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}