import { useParams, useNavigate } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { money, dateFmt } from "../../lib/format";
import { log } from "../../lib/audit";
import type { SabbathEntry } from "../../types";

export default function EntryDetail() {
  const { id } = useParams();
  const [entries, setEntries] = useStore<SabbathEntry[]>("entries", []);
  const nav = useNavigate();
  const e = entries.find((x) => x.id === id);
  if (!e) return <div className="card">Haipo.</div>;
  const approve = () => {
    const next = entries.map((x) => x.id === id ? { ...x, approvedBy: "Mchungaji", approvedAt: new Date().toISOString(), closed: true } : x);
    setEntries(next); log("APPROVE", "entry", id!); nav("/entries");
  };
  return (
    <div className="space-y-4">
      <h1 className="page-title">Ingizo la {dateFmt(e.date)}</h1>
      <div className="card">
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>Sabato: <b>{e.sabbathNumber}</b></div>
          <div>Risiti: <b>{e.receiptNo}</b></div>
          <div>Zaka: <b>{money(e.tithe)}</b></div>
          <div>Sadaka: <b>{money(e.sadakaTotal)}</b></div>
          <div>SEC 50%: <b>{money(e.sadakaTotal * 0.5)}</b></div>
          <div>Hali: <b>{e.closed ? "Imefungwa" : "Wazi"}</b></div>
        </div>
      </div>
      {!e.closed && <button className="btn-success" onClick={approve}>Idhinisha & Funga</button>}
    </div>
  );
}