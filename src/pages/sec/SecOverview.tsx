import { useMemo } from "react";
import {
  FiBarChart2, FiDollarSign, FiTrendingUp, FiGift,
  FiArrowUp, FiArrowDown, FiMinus, FiCalendar,
} from "react-icons/fi";
import { FaCampground } from "react-icons/fa6";
import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { SEC_BREAKDOWN, currentMonth } from "../../lib/compute";
import { money } from "../../lib/format";
import type { SabbathEntry } from "../../types";

export default function SecOverview() {
  const [church] = useActiveChurch();
  const [all] = useStore<SabbathEntry[]>("entries", []);
  const entries = all.filter((e) => e.churchId === church.id);
  const month = currentMonth();

  const prevMonth = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 7);
  }, []);

  const b = useMemo(() => SEC_BREAKDOWN(entries.filter((e) => e.month === month)), [entries, month]);
  const prev = useMemo(() => SEC_BREAKDOWN(entries.filter((e) => e.month === prevMonth)), [entries, prevMonth]);

  const diff = b.total - prev.total;
  const pct = prev.total > 0 ? (diff / prev.total) * 100 : 0;
  const sabbaths = entries.filter((e) => e.month === month).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <div className="flex items-center gap-2">
          <FiBarChart2 className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">SEC Amana Overview</h1>
            <p className="text-xs text-slate-500">{church.name}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-lg px-2.5 py-1 w-fit">
          <FiCalendar size={14} /> {month}
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatItem icon={<FiDollarSign size={18} />} label="Zaka" value={money(b.tithe)} />
        <StatItem icon={<FiTrendingUp size={18} />} label="Sadaka 50%" value={money(b.sadakaSEC)} />
        <StatItem icon={<FaCampground size={18} />} label="Makambi" value={money(b.camps)} />
        <StatItem icon={<FiGift size={18} />} label="Sadaka Maalum" value={money(b.specials)} />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="md:col-span-2 bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-5">
          <div className="text-sm opacity-90">Jumla Kuu ya Amana</div>
          <div className="text-3xl font-bold mt-1">{money(b.total)}</div>
          <div className="text-xs opacity-80 mt-1">
            Sabato zilizoingizwa: {sabbaths} · Mwezi: {month}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col justify-between">
          <div>
            <div className="text-xs text-slate-500">Mwezi uliopita</div>
            <div className="text-sm font-semibold text-slate-800 mt-1">{prevMonth}</div>
            <div className="text-lg font-bold text-slate-800 mt-1">{money(prev.total)}</div>
          </div>
          <div
            className={`mt-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg px-2.5 py-1 w-fit ${
              diff > 0
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : diff < 0
                ? "bg-red-50 text-red-700 border border-red-200"
                : "bg-slate-50 text-slate-600 border border-slate-200"
            }`}
          >
            {diff > 0 ? <FiArrowUp size={14} /> : diff < 0 ? <FiArrowDown size={14} /> : <FiMinus size={14} />}
            {diff === 0 ? "Hakuna mabadiliko" : `${Math.abs(pct).toFixed(1)}%`}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
        <h2 className="font-semibold text-slate-800 text-sm">Mgawanyo wa Amana</h2>
        <BreakdownBar label="Zaka" value={b.tithe} total={b.total} color="bg-brand-600" />
        <BreakdownBar label="Sadaka 50%" value={b.sadakaSEC} total={b.total} color="bg-brand-400" />
        <BreakdownBar label="Makambi" value={b.camps} total={b.total} color="bg-emerald-500" />
        <BreakdownBar label="Sadaka Maalum" value={b.specials} total={b.total} color="bg-amber-500" />
      </div>
    </div>
  );
}

function StatItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span className="text-brand-600">{icon}</span>
        {label}
      </div>
      <div className="text-lg font-bold mt-1 text-slate-800">{value}</div>
    </div>
  );
}

function BreakdownBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-600 mb-1">
        <span className="font-medium">{label}</span>
        <span>
          {money(value)} <span className="text-slate-400">({pct.toFixed(1)}%)</span>
        </span>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
        <div className={`h-2 ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}