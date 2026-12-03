import { useStore } from "../lib/useStore";
import { SEC_BREAKDOWN } from "../lib/compute";
import { money } from "../lib/format";
import type { SabbathEntry } from "../types";

export default function Comparisons() {
  const [entries] = useStore<SabbathEntry[]>("entries", []);
  const cur = new Date(); const prev = new Date(); prev.setMonth(cur.getMonth() - 1);
  const cm = cur.toISOString().slice(0,7), pm = prev.toISOString().slice(0,7);
  const bC = SEC_BREAKDOWN(entries.filter((e) => e.month === cm));
  const bP = SEC_BREAKDOWN(entries.filter((e) => e.month === pm));
  return (
    <div className="space-y-4">
      <h1 className="page-title">Ulinganisho wa Miezi</h1>
      <div className="card grid grid-cols-3 gap-3 text-sm">
        <div></div><div className="font-semibold">{pm}</div><div className="font-semibold">{cm}</div>
        <div>Zaka</div><div>{money(bP.tithe)}</div><div>{money(bC.tithe)}</div>
        <div>Sadaka SEC</div><div>{money(bP.sadakaSEC)}</div><div>{money(bC.sadakaSEC)}</div>
        <div>Makambi</div><div>{money(bP.camps)}</div><div>{money(bC.camps)}</div>
        <div>Jumla</div><div className="font-bold">{money(bP.total)}</div><div className="font-bold">{money(bC.total)}</div>
      </div>
    </div>
  );
}