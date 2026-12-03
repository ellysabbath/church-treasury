import { Link } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { ACCOUNTS } from "../../lib/accounts";
import { deptBalance } from "../../lib/compute";
import { money, currentMonth } from "../../lib/format";
import Table from "../../components/Table";
import type { SabbathEntry, Expense, BudgetTransfer } from "../../types";

export default function AccountsOverview() {
  const [entries] = useStore<SabbathEntry[]>("entries", []);
  const [expenses] = useStore<Expense[]>("expenses", []);
  const [transfers] = useStore<BudgetTransfer[]>("transfers", []);
  const m = currentMonth();
  return (
    <div className="space-y-4">
      <h1 className="page-title">Akaunti 21 za Kanisa — {m}</h1>
      <Table head={["#", "Akaunti", "Mapato", "Matumizi", "Salio", ""]}>
        {ACCOUNTS.map((a, i) => {
          const b = deptBalance(a, m, entries, expenses, 0, transfers);
          return (
            <tr key={a.id} className="border-t">
              <td className="p-2">{i + 1}</td>
              <td className="p-2">{a.name}</td>
              <td className="p-2">{money(b.income)}</td>
              <td className="p-2">{money(b.spent)}</td>
              <td className="p-2 font-medium">{money(b.closing)}</td>
              <td className="p-2"><Link className="btn" to={`/church/${a.id}`}>Fungua</Link></td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}