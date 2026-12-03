import { useState } from "react";
import { useStore } from "../../lib/useStore";
import { money, dateFmt } from "../../lib/format";
import Table from "../../components/Table";
import type { SabbathEntry } from "../../types";

export default function EntryHistory() {
  const [entries] = useStore<SabbathEntry[]>("entries", []);
  const [m, setM] = useState("");
  const filtered = m ? entries.filter((e) => e.month === m) : entries;
  return (
    <div className="space-y-4">
      <h1 className="page-title">Historia ya Maingizo</h1>
      <input type="month" className="input max-w-xs" value={m} onChange={(e) => setM(e.target.value)} />
      <Table head={["Tarehe", "Sabato", "Zaka", "Sadaka", "Risiti", "Hali"]}>
        {filtered.map((e) => (
          <tr key={e.id} className="border-t">
            <td className="p-2">{dateFmt(e.date)}</td>
            <td className="p-2">{e.sabbathNumber}</td>
            <td className="p-2">{money(e.tithe)}</td>
            <td className="p-2">{money(e.sadakaTotal)}</td>
            <td className="p-2">{e.receiptNo}</td>
            <td className="p-2">{e.closed ? "Imefungwa" : "Wazi"}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}