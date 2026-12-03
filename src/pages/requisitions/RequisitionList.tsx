import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { ACCOUNTS } from "../../lib/accounts";
import { money } from "../../lib/format";
import StatusBadge from "../../components/StatusBadge";
import type { Requisition } from "../../types";

export default function Requisitions() {
  const [church] = useActiveChurch();
  const [all] = useStore<Requisition[]>("requisitions", []);
  const reqs = all.filter((r) => r.churchId === church.id);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="page-title">Maombi ya Matumizi — {church.name}</h1>
        <Link to="/requisitions/new" className="btn-primary">+ New</Link>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Na.</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Idara</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Kiasi</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Hali</th>
              <th></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {reqs.map((r) => (
              <tr key={r.id} className="hover:bg-brand-50/50">
                <td className="p-3">{r.id}</td>
                <td className="p-3">{ACCOUNTS.find((a) => a.id === r.departmentId)?.name}</td>
                <td className="p-3 text-right">{money(r.amount)}</td>
                <td className="p-3"><StatusBadge status={r.status} /></td>
                <td className="p-3"><Link className="btn" to={`/requisitions/${r.id}`}>Fungua</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}