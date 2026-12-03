import { useState } from "react";
import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { money, dateFmt } from "../../lib/format";
import type { SabbathEntry } from "../../types";

export default function EntryHistory() {
  const [church] = useActiveChurch();
  const [all] = useStore<SabbathEntry[]>("entries", []);
  const entries = all.filter((e) => e.churchId === church.id);
  const [m, setM] = useState("");
  const filtered = m ? entries.filter((e) => e.month === m) : entries;

  return (
    <div className="space-y-4">
      <h1 className="page-title">Historia ya Maingizo — {church.name}</h1>
      <input type="month" className="input max-w-xs" value={m} onChange={(e) => setM(e.target.value)} />
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Tarehe</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Sabato</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Zaka</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Sadaka</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Risiti</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Hali</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((e) => (
              <tr key={e.id} className="hover:bg-brand-50/50">
                <td className="p-3">{dateFmt(e.date)}</td>
                <td className="p-3">{e.sabbathNumber}</td>
                <td className="p-3 text-right">{money(e.tithe)}</td>
                <td className="p-3 text-right">{money(e.sadakaTotal)}</td>
                <td className="p-3">{e.receiptNo}</td>
                <td className="p-3">{e.closed ? "Imefungwa" : "Wazi"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}