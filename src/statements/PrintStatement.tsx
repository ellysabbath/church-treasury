import { useStore } from "../lib/useStore";
import { useActiveChurch } from "../lib/churches";
import { SEC_BREAKDOWN, currentMonth } from "../lib/compute";
import { money } from "../lib/format";
import type { SabbathEntry } from "../types";

export default function PrintStatement() {
  const [church] = useActiveChurch();
  const [all] = useStore<SabbathEntry[]>("entries", []);
  const entries = all.filter((e) => e.churchId === church.id);
  const b = SEC_BREAKDOWN(entries.filter((e) => e.month === currentMonth()));

  return (
    <div className="space-y-4">
      <button className="btn print:hidden" onClick={() => window.print()}>Chapisha</button>
      <div className="card">
        <h2 className="text-xl font-bold">{church.name}</h2>
        <p className="text-sm text-slate-600">{church.address}</p>
        <p className="text-sm">Mwezi: {currentMonth()}</p>
        <table className="w-full mt-4 text-sm">
          <tbody>
            <tr><td className="p-1">Zaka</td><td className="text-right">{money(b.tithe)}</td></tr>
            <tr><td className="p-1">Sadaka 50% SEC</td><td className="text-right">{money(b.sadakaSEC)}</td></tr>
            <tr><td className="p-1">Makambi</td><td className="text-right">{money(b.camps)}</td></tr>
            <tr><td className="p-1">Sadaka Maalum</td><td className="text-right">{money(b.specials)}</td></tr>
            <tr className="font-bold border-t"><td className="p-1">Jumla Kuu</td><td className="text-right">{money(b.total)}</td></tr>
          </tbody>
        </table>
        <div className="mt-10 grid grid-cols-3 gap-6 text-xs text-center">
          <div className="border-t pt-1">Mweka Hazina</div>
          <div className="border-t pt-1">Mchungaji</div>
          <div className="border-t pt-1">Katibu</div>
        </div>
      </div>
    </div>
  );
}