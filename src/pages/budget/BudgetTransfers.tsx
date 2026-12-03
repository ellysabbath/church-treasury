import { useState } from "react";
import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { ACCOUNTS } from "../../lib/accounts";
import { money, todayISO } from "../../lib/format";
import Field from "../../components/Field";
import type { BudgetTransfer } from "../../types";

export default function BudgetTransfers() {
  const [church] = useActiveChurch();
  const [all, setAll] = useStore<BudgetTransfer[]>("transfers", []);
  const transfers = all.filter((t) => t.churchId === church.id);
  const [f, setF] = useState<BudgetTransfer>({
    id: "",
    churchId: church.id,
    fromId: ACCOUNTS[1].id,
    toId: ACCOUNTS[2].id,
    amount: 0,
    reason: "",
    approvedBy: "",
    date: todayISO(),
  });

  const save = () => {
    setAll([...all, { ...f, churchId: church.id, id: crypto.randomUUID() }]);
    setF({ ...f, amount: 0, reason: "" });
  };

  return (
    <div className="space-y-4">
      <h1 className="page-title">Uhamishaji wa Bajeti — {church.name}</h1>
      <div className="card grid grid-cols-2 md:grid-cols-3 gap-3">
        <Field label="Kutoka">
          <select className="input" value={f.fromId} onChange={(e) => setF({ ...f, fromId: e.target.value })}>
            {ACCOUNTS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </Field>
        <Field label="Kwenda">
          <select className="input" value={f.toId} onChange={(e) => setF({ ...f, toId: e.target.value })}>
            {ACCOUNTS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </Field>
        <Field label="Kiasi"><input type="number" className="input" value={f.amount} onChange={(e) => setF({ ...f, amount: Number(e.target.value) })} /></Field>
        <Field label="Sababu"><input className="input" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
        <Field label="Aliyeidhinisha"><input className="input" value={f.approvedBy} onChange={(e) => setF({ ...f, approvedBy: e.target.value })} /></Field>
        <button className="btn-primary self-end" onClick={save}>Hifadhi</button>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Tarehe</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Kutoka</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Kwenda</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Kiasi</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Sababu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {transfers.map((t) => (
              <tr key={t.id} className="hover:bg-brand-50/50">
                <td className="p-3">{t.date}</td>
                <td className="p-3">{ACCOUNTS.find((a) => a.id === t.fromId)?.name}</td>
                <td className="p-3">{ACCOUNTS.find((a) => a.id === t.toId)?.name}</td>
                <td className="p-3 text-right">{money(t.amount)}</td>
                <td className="p-3">{t.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}