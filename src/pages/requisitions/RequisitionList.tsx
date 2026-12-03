import { Link } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { ACCOUNTS } from "../../lib/accounts";
import { money } from "../../lib/format";
import Table from "../../components/Table";
import StatusBadge from "../../components/StatusBadge";
import type { Requisition } from "../../types";

export default function RequisitionList() {
  const [reqs] = useStore<Requisition[]>("requisitions", []);
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="page-title">Maombi ya Matumizi</h1>
        <Link to="/requisitions/new" className="btn-primary">+ New</Link>
      </div>
      <Table head={["Na.", "Idara", "Kiasi", "Hali", ""]}>
        {reqs.map((r) => (
          <tr key={r.id} className="border-t">
            <td className="p-2">{r.id}</td>
            <td className="p-2">{ACCOUNTS.find((a) => a.id === r.departmentId)?.name}</td>
            <td className="p-2">{money(r.amount)}</td>
            <td className="p-2"><StatusBadge status={r.status} /></td>
            <td className="p-2"><Link className="btn" to={`/requisitions/${r.id}`}>Fungua</Link></td>
          </tr>
        ))}
      </Table>
    </div>
  );
}