import { useStore } from "../../lib/useStore";
import { SEC_BREAKDOWN } from "../../lib/compute";
import { money } from "../../lib/format";
import { useState } from "react";
import type { SabbathEntry } from "../../types";

export default function SecMonthlyReport() {
  const [entries] = useStore<SabbathEntry[]>("entries", []);
  const [m, setM] = useState(new Date().toISOString().slice(0,7));
  const b = SEC_BREAKDOWN(entries.filter((e) => e.month === m));
  return (
    <div className="space-y-4">
      <h1 className="page-title">SEC Monthly Report</h1>
      <input type="month" className="input max-w-xs" value={m} onChange={(e) => setM(e.target.value)} />
      <div className="card">
        <table className="w-full text-sm">
          <tbody>
            <tr><td>Zaka</td><td className="text-right">{money(b.tithe)}</td></tr>
            <tr><td>Sadaka 50%</td><td className="text-right">{money(b.sadakaSEC)}</td></tr>
            <tr><td>Makambi</td><td className="text-right">{money(b.camps)}</td></tr>
            <tr><td>Sadaka Maalum</td><td className="text-right">{money(b.specials)}</td></tr>
            <tr className="font-bold border-t"><td>Jumla</td><td className="text-right">{money(b.total)}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}