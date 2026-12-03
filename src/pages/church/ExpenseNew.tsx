import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { ACCOUNTS } from "../../lib/accounts";
import Field from "../../components/Field";
import { todayISO } from "../../lib/format";
import { log } from "../../lib/audit";
import type { Expense } from "../../types";

export default function ExpenseNew() {
  const [church] = useActiveChurch();
  const [expenses, setExpenses] = useStore<Expense[]>("expenses", []);
  const nav = useNavigate();
  const [f, setF] = useState<Expense>({
    id: "",
    churchId: church.id,
    date: todayISO(),
    departmentId: ACCOUNTS[1].id,
    amount: 0,
    reason: "",
    requestedBy: "",
    approvedBy: "",
    voucherNo: "",
    month: todayISO().slice(0, 7),
    paymentMethod: "CASH",
  });

  const save = () => {
    const e = { ...f, id: crypto.randomUUID(), churchId: church.id };
    setExpenses([...expenses, e]);
    log("CREATE", "expense", e.id, null, e);
    nav("/church/expenses");
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="page-title">Matumizi Mapya — {church.name}</h1>
      <div className="card grid grid-cols-2 gap-3">
        <Field label="Tarehe">
          <input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value, month: e.target.value.slice(0, 7) })} />
        </Field>
        <Field label="Idara">
          <select className="input" value={f.departmentId} onChange={(e) => setF({ ...f, departmentId: e.target.value })}>
            {ACCOUNTS.filter((a) => !a.isAutoSadaka).map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Kiasi">
          <input type="number" className="input" value={f.amount} onChange={(e) => setF({ ...f, amount: Number(e.target.value) })} />
        </Field>
        <Field label="Vocha/Risiti">
          <input className="input" value={f.voucherNo} onChange={(e) => setF({ ...f, voucherNo: e.target.value })} />
        </Field>
        <Field label="Sababu">
          <input className="input" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
        </Field>
        <Field label="Aliyeomba">
          <input className="input" value={f.requestedBy} onChange={(e) => setF({ ...f, requestedBy: e.target.value })} />
        </Field>
        <Field label="Aliyeidhinisha">
          <input className="input" value={f.approvedBy} onChange={(e) => setF({ ...f, approvedBy: e.target.value })} />
        </Field>
        <Field label="Njia">
          <select className="input" value={f.paymentMethod} onChange={(e) => setF({ ...f, paymentMethod: e.target.value as "BANK" | "CASH" })}>
            <option value="CASH">Cash</option>
            <option value="BANK">Bank</option>
          </select>
        </Field>
      </div>
      <button className="btn-primary" onClick={save}>Hifadhi</button>
    </div>
  );
}