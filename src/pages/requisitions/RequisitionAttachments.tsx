import { useParams } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import type { Requisition } from "../../types";

export default function RequisitionAttachments() {
  const { id } = useParams();
  const [church] = useActiveChurch();
  const [reqs] = useStore<Requisition[]>("requisitions", []);
  const r = reqs.find((x) => x.id === id && x.churchId === church.id);
  if (!r) return <div className="card">Haipo.</div>;

  return (
    <div className="space-y-4">
      <h1 className="page-title">Viambatanisho vya {r.id}</h1>
      <div className="card space-y-2 text-sm">
        {Object.entries(r.attachments).map(([k, v]) => (
          <div key={k} className="flex justify-between">
            <span>{k}</span>
            <span className={v ? "text-green-700" : "text-red-700"}>{v ? "Ndiyo" : "Hapana"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}