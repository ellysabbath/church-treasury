import { useStore } from "../lib/useStore";
import { useActiveChurch } from "../lib/churches";
import StatCard from "../components/StatCard";
import { SEC_BREAKDOWN, sadakaSplit, currentMonth } from "../lib/compute";
import { money } from "../lib/format";
import type { SabbathEntry } from "../types";

export default function Dashboard() {
  const [church] = useActiveChurch();
  const [allEntries] = useStore<SabbathEntry[]>("entries", []);
  const entries = allEntries.filter((e) => e.churchId === church.id);
  const month = currentMonth();
  const me = entries.filter((e) => e.month === month);
  const b = SEC_BREAKDOWN(me);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{church.name}</h1>
          <p className="text-sm text-slate-500">
            {church.address} · Mwezi wa {month}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Zaka (SEC)" value={money(b.tithe)} tone="blue" />
        <StatCard label="Sadaka 50% (SEC)" value={money(b.sadakaSEC)} tone="blue" />
        <StatCard label="Makambi (SEC)" value={money(b.camps)} tone="blue" />
        <StatCard label="Sadaka Maalum" value={money(b.specials)} tone="blue" />
      </div>

      <div className="card bg-gradient-to-r from-brand-600 to-brand-500 text-white border-0">
        <div className="text-sm opacity-90">Jumla Kuu ya Amana (SEC)</div>
        <div className="text-3xl font-bold mt-1">{money(b.total)}</div>
        <div className="text-xs opacity-80 mt-1">
          Sabato {me.length} zimeingizwa mwezi huu
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <StatCard
          label="Sadaka → Kanisa"
          value={money(me.reduce((s, e) => s + sadakaSplit(e.sadakaTotal).local, 0))}
          tone="green"
        />
        <StatCard label="Sabato zilizoingizwa" value={String(me.length)} />
      </div>
    </div>
  );
}