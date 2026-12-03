import { useState } from "react";
import { useStore } from "../../lib/useStore";
import { ACCOUNTS } from "../../lib/accounts";
import { money, todayISO } from "../../lib/format";
import Field from "../../components/Field";
import Table from "../../components/Table";
import type { BudgetTransfer } from "../../types";

export default function BudgetTransfers() {
  const [transfers, setTransfers] = useStore<BudgetTransfer[]>("transfers", []);
  const [f, setF] = useState<BudgetTransfer>({
    id: "", fromId: ACCOUNTS[1].id, toId: ACCOUNTS[2].id,
    amount: 0, reason: "", approvedBy: "", date: todayISO(),
  });
  const save = () => {
    setTransfers([...transfers, { ...f, id: crypto.randomUUID() }]);
    setF({ ...f, amount: 0, reason: "" });
  };
  return (
    <div className="space-y-4">
      <h1 className="page-title">Uhamishaji wa Bajeti</h1>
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
      <Table head={["Tarehe", "Kutoka", "Kwenda", "Kiasi", "Sababu"]}>
        {transfers.map((t) => (
          <tr key={t.id} className="border-t">
            <td className="p-2">{t.date}</td>
            <td className="p-2">{ACCOUNTS.find((a) => a.id === t.fromId)?.name}</td>
            <td className="p-2">{ACCOUNTS.find((a) => a.id === t.toId)?.name}</td>
            <td className="p-2">{money(t.amount)}</td>
            <td className="p-2">{t.reason}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}