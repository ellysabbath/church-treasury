import { Link } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { ACCOUNTS } from "../../lib/accounts";
import { money } from "../../lib/format";
import Table from "../../components/Table";
import type { Expense } from "../../types";

export default function Expenses() {
  const [expenses] = useStore<Expense[]>("expenses", []);
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="page-title">Matumizi</h1>
        <Link to="/church/expenses/new" className="btn-primary">+ Ongeza</Link>
      </div>
      <Table head={["Tarehe", "Idara", "Kiasi", "Sababu", "Vocha", "Njia"]}>
        {expenses.map((x) => (
          <tr key={x.id} className="border-t">
            <td className="p-2">{x.date}</td>
            <td className="p-2">{ACCOUNTS.find((a) => a.id === x.departmentId)?.name}</td>
            <td className="p-2">{money(x.amount)}</td>
            <td className="p-2">{x.reason}</td>
            <td className="p-2">{x.voucherNo}</td>
            <td className="p-2">{x.paymentMethod}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}