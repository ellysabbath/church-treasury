import { useStore } from "../../lib/useStore";
import { SEC_BREAKDOWN, currentMonth } from "../../lib/compute";
import { money } from "../../lib/format";
import StatCard from "../../components/StatCard";
import type { SabbathEntry } from "../../types";

export default function SecOverview() {
  const [entries] = useStore<SabbathEntry[]>("entries", []);
  const b = SEC_BREAKDOWN(entries.filter((e) => e.month === currentMonth()));
  return (
    <div className="space-y-4">
      <h1 className="page-title">SEC Amana Overview — {currentMonth()}</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Zaka" value={money(b.tithe)} />
        <StatCard label="Sadaka 50%" value={money(b.sadakaSEC)} />
        <StatCard label="Makambi" value={money(b.camps)} />
        <StatCard label="Sadaka Maalum" value={money(b.specials)} />
      </div>
      <div className="card">
        <div className="text-sm text-slate-500">Jumla Kuu ya Amana</div>
        <div className="text-3xl font-bold text-church">{money(b.total)}</div>
      </div>
    </div>
  );
}