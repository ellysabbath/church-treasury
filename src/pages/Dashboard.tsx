import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  FiHome, FiTrendingUp, FiTrendingDown, FiDollarSign,
  FiGift, FiPlusCircle, FiFileText, FiBarChart2,
  FiArrowUp, FiArrowDown, FiMinus, FiCalendar,
} from "react-icons/fi";
import { FaCampground } from "react-icons/fa6";
import { useStore } from "../lib/useStore";
import { useActiveChurch } from "../lib/churches";
import StatCard from "../components/StatCard";
import { SEC_BREAKDOWN, sadakaSplit, currentMonth } from "../lib/compute";
import { money } from "../lib/format";
import type { SabbathEntry, Expense } from "../types";

export default function Dashboard() {
  const [church] = useActiveChurch();
  const [allEntries] = useStore<SabbathEntry[]>("entries", []);
  const [allExpenses] = useStore<Expense[]>("expenses", []);

  const entries = useMemo(
    () => allEntries.filter((e) => e.churchId === church.id),
    [allEntries, church.id]
  );
  const expenses = useMemo(
    () => allExpenses.filter((e) => e.churchId === church.id),
    [allExpenses, church.id]
  );

  const month = currentMonth();
  const prevMonth = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 7);
  }, []);

  const me = useMemo(() => entries.filter((e) => e.month === month), [entries, month]);
  const prev = useMemo(() => entries.filter((e) => e.month === prevMonth), [entries, prevMonth]);

  const b = SEC_BREAKDOWN(me);
  const bPrev = SEC_BREAKDOWN(prev);

  const sadakaChurch = me.reduce((s, e) => s + sadakaSplit(e.sadakaTotal).local, 0);
  const totalExpenses = expenses
    .filter((x) => x.month === month)
    .reduce((s, x) => s + x.amount, 0);

  const diff = b.total - bPrev.total;
  const pct = bPrev.total > 0 ? (diff / bPrev.total) * 100 : 0;

  return (
    <div className="space-y-5">
      {/* Church header card */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiHome size={22} />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-800">{church.name}</h1>
            <p className="text-sm text-slate-500">
              {church.code} · {church.address}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 w-fit">
          <FiCalendar size={14} />
          {month}
        </div>
      </div>

      {/* Quick actions */}
      <div className="flex flex-wrap gap-2">
        <Link to="/entries/new" className="btn-primary inline-flex items-center gap-1.5">
          <FiPlusCircle size={15} /> Ingizo Jipya
        </Link>
        <Link to="/church/expenses/new" className="btn inline-flex items-center gap-1.5">
          <FiTrendingDown size={15} /> Matumizi Mapya
        </Link>
        <Link to="/statement" className="btn inline-flex items-center gap-1.5">
          <FiFileText size={15} /> Financial Statement
        </Link>
        <Link to="/reports/sec" className="btn inline-flex items-center gap-1.5">
          <FiBarChart2 size={15} /> SEC Monthly
        </Link>
      </div>

      {/* SEC breakdown cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Zaka (SEC)" value={money(b.tithe)} tone="blue" />
        <StatCard label="Sadaka 50% (SEC)" value={money(b.sadakaSEC)} tone="blue" />
        <StatCard label="Makambi (SEC)" value={money(b.camps)} tone="blue" />
        <StatCard label="Sadaka Maalum" value={money(b.specials)} tone="blue" />
      </div>

      {/* Grand total + comparison */}
      <div className="grid gap-3 md:grid-cols-3">
        <div className="md:col-span-2 bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-5">
          <div className="text-sm opacity-90">Jumla Kuu ya Amana (SEC)</div>
          <div className="text-3xl font-bold mt-1">{money(b.total)}</div>
          <div className="text-xs opacity-80 mt-1">
            Sabato {me.length} zimeingizwa mwezi huu · {month}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col justify-between">
          <div>
            <div className="text-xs text-slate-500">Mwezi uliopita</div>
            <div className="text-sm font-semibold text-slate-800 mt-1">{prevMonth}</div>
            <div className="text-lg font-bold text-slate-800 mt-1">{money(bPrev.total)}</div>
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

      {/* Income vs Expense + Sadaka */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <FiTrendingUp size={14} /> Sadaka → Kanisa
          </div>
          <div className="text-xl font-bold mt-1 text-emerald-800">{money(sadakaChurch)}</div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-red-700">
            <FiTrendingDown size={14} /> Matumizi ya Mwezi
          </div>
          <div className="text-xl font-bold mt-1 text-red-800">{money(totalExpenses)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <FiDollarSign size={14} /> Sabato Zilizoingizwa
          </div>
          <div className="text-xl font-bold mt-1 text-slate-800">{me.length}</div>
        </div>
      </div>

      {/* Breakdown bars */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
        <h2 className="font-semibold text-slate-800 text-sm">Mgawanyo wa Amana</h2>
        <BreakdownBar label="Zaka" value={b.tithe} total={b.total} color="bg-brand-600" icon={<FiDollarSign size={12} />} />
        <BreakdownBar label="Sadaka 50%" value={b.sadakaSEC} total={b.total} color="bg-brand-400" icon={<FiTrendingUp size={12} />} />
        <BreakdownBar label="Makambi" value={b.camps} total={b.total} color="bg-emerald-500" icon={<FaCampground size={12} />} />
        <BreakdownBar label="Sadaka Maalum" value={b.specials} total={b.total} color="bg-amber-500" icon={<FiGift size={12} />} />
      </div>
    </div>
  );
}

function BreakdownBar({
  label, value, total, color, icon,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
  icon?: React.ReactNode;
}) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-600 mb-1">
        <span className="font-medium inline-flex items-center gap-1">
          {icon}
          {label}
        </span>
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