import { useParams, useNavigate, Link } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { ACCOUNTS } from "../../lib/accounts";
import { money } from "../../lib/format";
import StatusBadge from "../../components/StatusBadge";
import { log } from "../../lib/audit";
import type { Requisition } from "../../types";

export default function RequisitionDetail() {
  const { id } = useParams();
  const [church] = useActiveChurch();
  const nav = useNavigate();
  const [reqs, setReqs] = useStore<Requisition[]>("requisitions", []);
  const r = reqs.find((x) => x.id === id && x.churchId === church.id);

  if (!r) return <div className="card">Haipo.</div>;

  const setStatus = (status: Requisition["status"], extra: Partial<Requisition> = {}) => {
    setReqs(reqs.map((x) => (x.id === id ? { ...x, status, ...extra } : x)));
    log("STATUS", "requisition", id!, r.status, status);
    nav("/requisitions");
  };

  return (
    <div className="space-y-4">
      <h1 className="page-title">{r.id}</h1>
      <div className="card grid grid-cols-2 gap-2 text-sm">
        <div>Idara: <b>{ACCOUNTS.find((a) => a.id === r.departmentId)?.name}</b></div>
        <div>Kiasi: <b>{money(r.amount)}</b></div>
        <div>Hali: <StatusBadge status={r.status} /></div>
        <div>Muombaji: {r.requestedBy}</div>
        <div className="col-span-2">Sababu: {r.reason}</div>
      </div>
      <Link to={`/requisitions/${id}/attachments`} className="btn">Viambatanisho</Link>
      <div className="flex gap-2">
        {r.status === "INASUBIRI" && <button className="btn" onClick={() => setStatus("AMEKAGULIWA")}>Kagua</button>}
        {r.status === "AMEKAGULIWA" && (
          <>
            <button className="btn-primary" onClick={() => setStatus("IMEIDHINISHWA", { approvedBy: "Mchungaji", approvedAt: new Date().toISOString() })}>Idhinisha</button>
            <button className="btn-danger" onClick={() => { const reason = prompt("Sababu ya kukataa"); if (reason) setStatus("IMEKATAA", { rejectionReason: reason }); }}>Kataa</button>
          </>
        )}
        {r.status === "IMEIDHINISHWA" && <button className="btn-success" onClick={() => setStatus("IMELIPWA")}>Lipa</button>}
      </div>
    </div>
  );
}
