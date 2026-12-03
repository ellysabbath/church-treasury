import { Link } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { money, dateFmt } from "../../lib/format";
import type { SabbathEntry } from "../../types";

export default function SabbathEntries() {
  const [church] = useActiveChurch();
  const [all] = useStore<SabbathEntry[]>("entries", []);
  const entries = all.filter((e) => e.churchId === church.id);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="page-title">Sabbath Entries — {church.name}</h1>
        <Link to="/entries/new" className="btn-primary">+ New Entry</Link>
      </div>
      {entries.length === 0 ? (
        <div className="card text-slate-500">Hakuna ingizo bado.</div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Tarehe</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Sabato</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Zaka</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Sadaka</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">SEC 50%</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Risiti</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.map((e) => (
                <tr key={e.id} className="hover:bg-brand-50/50">
                  <td className="p-3">{dateFmt(e.date)}</td>
                  <td className="p-3">{e.sabbathNumber}</td>
                  <td className="p-3 text-right">{money(e.tithe)}</td>
                  <td className="p-3 text-right">{money(e.sadakaTotal)}</td>
                  <td className="p-3 text-right">{money(e.sadakaTotal * 0.5)}</td>
                  <td className="p-3">{e.receiptNo}</td>
                  <td className="p-3"><Link className="btn" to={`/entries/${e.id}`}>Fungua</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}