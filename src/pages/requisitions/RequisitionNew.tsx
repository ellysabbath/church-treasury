import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { ACCOUNTS } from "../../lib/accounts";
import Field from "../../components/Field";
import { todayISO } from "../../lib/format";
import { log } from "../../lib/audit";
import type { Requisition } from "../../types";

export default function RequisitionNew() {
  const [church] = useActiveChurch();
  const [reqs, setReqs] = useStore<Requisition[]>("requisitions", []);
  const nav = useNavigate();
  const [f, setF] = useState<Omit<Requisition, "id" | "createdAt">>({
    churchId: church.id,
    date: todayISO(),
    departmentId: ACCOUNTS[1].id,
    requestedBy: "",
    amount: 0,
    reason: "",
    neededBy: "",
    attachments: { signedForm: false, quotations: false, invoice: false, photoOrLetter: false, boardMinutes: false },
    status: "INASUBIRI",
  });

  const submit = () => {
    const needQuotes = f.amount > 200_000;
    if (!f.attachments.signedForm) return alert("Fomu yenye sahihi inahitajika");
    if (needQuotes && !f.attachments.quotations) return alert("Nukuu 3 zinahitajika");
    if (!f.attachments.invoice) return alert("Invoice inahitajika");
    if (!f.attachments.photoOrLetter) return alert("Picha/Barua inahitajika");
    const r: Requisition = { ...f, churchId: church.id, id: `REQ-${String(reqs.length + 1).padStart(3, "0")}`, createdAt: new Date().toISOString() };
    setReqs([...reqs, r]);
    log("CREATE", "requisition", r.id);
    nav("/requisitions");
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="page-title">Ombi Jipya — {church.name}</h1>
      <div className="card grid grid-cols-2 gap-3">
        <Field label="Tarehe"><input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Idara">
          <select className="input" value={f.departmentId} onChange={(e) => setF({ ...f, departmentId: e.target.value })}>
            {ACCOUNTS.filter((a) => !a.isAutoSadaka).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </Field>
        <Field label="Muombaji"><input className="input" value={f.requestedBy} onChange={(e) => setF({ ...f, requestedBy: e.target.value })} /></Field>
        <Field label="Kiasi"><input type="number" className="input" value={f.amount} onChange={(e) => setF({ ...f, amount: Number(e.target.value) })} /></Field>
        <Field label="Inahitajika lini"><input type="date" className="input" value={f.neededBy} onChange={(e) => setF({ ...f, neededBy: e.target.value })} /></Field>
        <Field label="Sababu"><input className="input" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
      </div>
      <div className="card space-y-1 text-sm">
        <div className="font-medium mb-2">Viambatanisho</div>
        {([
          ["signedForm", "Fomu iliyojazwa & sahihi"],
          ["quotations", f.amount > 200_000 ? "Nukuu 3 za bei *" : "Nukuu 3 (si lazima)"],
          ["invoice", "Invoice/Proforma"],
          ["photoOrLetter", "Picha/Barua"],
          ["boardMinutes", "Dakika za Bodi"],
        ] as const).map(([k, label]) => (
          <label key={k} className="flex items-center gap-2">
            <input type="checkbox" checked={f.attachments[k]} onChange={(e) => setF({ ...f, attachments: { ...f.attachments, [k]: e.target.checked } })} />
            {label}
          </label>
        ))}
      </div>
      <button className="btn-primary" onClick={submit}>Wasilisha</button>
    </div>
  );
}