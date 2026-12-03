import { useMemo, useState } from "react";
import {
  FiPieChart, FiCalendar, FiPrinter, FiCheckCircle, FiAlertCircle, FiClock,
  FiDollarSign, FiGift, FiTrendingUp,
} from "react-icons/fi";
import { FaCampground } from "react-icons/fa6";
import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { SEC_BREAKDOWN } from "../../lib/compute";
import { money } from "../../lib/format";
import { useAutoSubmit } from "../../lib/autoSubmit";
import type { SabbathEntry, Report } from "../../types";

export default function SecMonthlyReport() {
  const [church] = useActiveChurch();
  const [all] = useStore<SabbathEntry[]>("entries", []);
  const [allReports] = useStore<Report[]>("reports", []);
  const auto = useAutoSubmit();
  const [m, setM] = useState(new Date().toISOString().slice(0, 7));

  const entries = all.filter((e) => e.churchId === church.id);
  const b = useMemo(() => SEC_BREAKDOWN(entries.filter((e) => e.month === m)), [entries, m]);
  const monthReport = allReports.find((r) => r.churchId === church.id && r.type === "SEC_AMANA" && r.month === m);
  const submitted = monthReport?.submitted ?? false;

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiPieChart className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">SEC Monthly Report</h1>
            <p className="text-xs text-slate-500">{church.name}</p>
          </div>
        </div>
        <button className="btn print:hidden" onClick={() => window.print()}>
          <FiPrinter className="inline mr-1" size={14} /> Chapisha / PDF
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center gap-3 print:hidden">
        <div className="flex items-center gap-2">
          <FiCalendar className="text-slate-400" size={16} />
          <span className="text-sm text-slate-600 font-medium">Mwezi:</span>
          <input type="month" className="input max-w-[200px]" value={m} onChange={(e) => setM(e.target.value)} />
        </div>
        <div className="sm:ml-auto flex items-center gap-2 text-xs">
          {submitted ? (
            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-lg font-medium">
              <FiCheckCircle size={14} /> Imewasilishwa
            </span>
          ) : auto?.overdue ? (
            <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 border border-red-200 px-2.5 py-1 rounded-lg font-medium animate-pulse">
              <FiAlertCircle size={14} /> Inachelewa
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-lg font-medium">
              <FiClock size={14} /> Inasubiri
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatItem icon={<FiDollarSign size={18} />} label="Zaka" value={money(b.tithe)} />
        <StatItem icon={<FiTrendingUp size={18} />} label="Sadaka 50%" value={money(b.sadakaSEC)} />
        <StatItem icon={<FaCampground size={18} />} label="Makambi" value={money(b.camps)} />
        <StatItem icon={<FiGift size={18} />} label="Sadaka Maalum" value={money(b.specials)} />
      </div>

      <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-5">
        <div className="text-sm opacity-90">Jumla Kuu ya Amana (SEC)</div>
        <div className="text-3xl font-bold mt-1">{money(b.total)}</div>
        <div className="text-xs opacity-80 mt-1">
          Sabato: {entries.filter((e) => e.month === m).length} · Mwezi: {m}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <tbody className="divide-y divide-slate-100">
            <Row label="Zaka (100% inaenda SEC)" value={money(b.tithe)} />
            <Row label="Sadaka 50% (sehemu ya SEC)" value={money(b.sadakaSEC)} />
            <Row label="Makambi ya SEC" value={money(b.camps)} />
            <Row label="Sadaka Maalum" value={money(b.specials)} />
            <tr className="bg-brand-50">
              <td className="p-3 font-bold text-brand-900">JUMLA KUU</td>
              <td className="p-3 text-right font-bold text-brand-900">{money(b.total)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span className="text-brand-600">{icon}</span>
        {label}
      </div>
      <div className="text-lg font-bold mt-1 text-slate-800">{value}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <tr className="hover:bg-brand-50/40 transition-colors">
      <td className="p-3 text-slate-700">{label}</td>
      <td className="p-3 text-right font-medium text-slate-800">{value}</td>
    </tr>
  );
}