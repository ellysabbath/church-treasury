import { useMemo, useState } from "react";
import {
  FiPieChart, FiCalendar, FiPrinter, FiDownload,
  FiCheckCircle, FiAlertCircle, FiClock,
  FiDollarSign, FiGift, FiTrendingUp,
} from "react-icons/fi";
import { useStore } from "../../lib/useStore";
import { SEC_BREAKDOWN } from "../../lib/compute";
import { money } from "../../lib/format";
import { useAutoSubmit } from "../../lib/autoSubmit";
import type { SabbathEntry, Report } from "../../types";
import { FaCampground } from "react-icons/fa6";

export default function SecMonthlyReport() {
  const [entries] = useStore<SabbathEntry[]>("entries", []);
  const [reports] = useStore<Report[]>("reports", []);
  const auto = useAutoSubmit();
  const [m, setM] = useState(new Date().toISOString().slice(0, 7));

  const b = useMemo(
    () => SEC_BREAKDOWN(entries.filter((e) => e.month === m)),
    [entries, m]
  );

  const monthReport = reports.find((r) => r.type === "SEC_AMANA" && r.month === m);
  const submitted = monthReport?.submitted ?? false;
  const submittedAt = monthReport?.submittedAt;

  const print = () => window.print();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiPieChart className="text-brand-600" size={22} />
          <h1 className="page-title mb-0">SEC Monthly Report</h1>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <button className="btn" onClick={print}>
            <FiPrinter className="inline mr-1" size={14} /> Chapisha / PDF
          </button>
        </div>
      </div>

      {/* Month picker + status */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center gap-3 print:hidden">
        <div className="flex items-center gap-2">
          <FiCalendar className="text-slate-400" size={16} />
          <span className="text-sm text-slate-600 font-medium">Mwezi:</span>
          <input
            type="month"
            className="input max-w-[200px]"
            value={m}
            onChange={(e) => setM(e.target.value)}
          />
        </div>

        <div className="sm:ml-auto flex items-center gap-2 text-xs">
          {submitted ? (
            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-lg font-medium">
              <FiCheckCircle size={14} />
              Imewasilishwa{submittedAt ? ` · ${submittedAt.slice(0, 10)}` : ""}
            </span>
          ) : auto?.overdue ? (
            <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 border border-red-200 px-2.5 py-1 rounded-lg font-medium animate-pulse">
              <FiAlertCircle size={14} />
              Inachelewa
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-lg font-medium">
              <FiClock size={14} />
              Inasubiri kutuma
            </span>
          )}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatItem
          icon={<FiDollarSign size={18} />}
          label="Zaka (100%)"
          value={money(b.tithe)}
          tone="blue"
        />
        <StatItem
          icon={<FiTrendingUp size={18} />}
          label="Sadaka 50% (SEC)"
          value={money(b.sadakaSEC)}
          tone="blue"
        />
        <StatItem
          icon={<FaCampground size={18} />}
          label="Makambi (SEC)"
          value={money(b.camps)}
          tone="blue"
        />
        <StatItem
          icon={<FiGift size={18} />}
          label="Sadaka Maalum"
          value={money(b.specials)}
          tone="blue"
        />
      </div>

      {/* Grand total banner */}
      <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-5">
        <div className="text-sm opacity-90">Jumla Kuu ya Amana (SEC)</div>
        <div className="text-3xl font-bold mt-1">{money(b.total)}</div>
        <div className="text-xs opacity-80 mt-1">
          Sabato zilizoingizwa: {entries.filter((e) => e.month === m).length} · Mwezi: {m}
        </div>
      </div>

      {/* Detail table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 bg-brand-50">
          <h2 className="font-semibold text-brand-800 text-sm">Mchanganuo wa Amana</h2>
        </div>
        <table className="w-full text-sm">
          <tbody className="divide-y divide-slate-100">
            <DetailRow label="Zaka (100% inaenda SEC)" value={b.tithe} />
            <DetailRow label="Sadaka 50% (sehemu ya SEC)" value={b.sadakaSEC} />
            <DetailRow label="Makambi ya SEC" value={b.camps} />
            <DetailRow label="Sadaka Maalum" value={b.specials} />
            <tr className="bg-brand-50">
              <td className="p-3 font-bold text-brand-900">JUMLA KUU</td>
              <td className="p-3 text-right font-bold text-brand-900">{money(b.total)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Signature block — visible only on print */}
      <div className="hidden print:block mt-10">
        <div className="grid grid-cols-3 gap-6 text-xs text-center">
          <div className="border-t pt-1">Mweka Hazina</div>
          <div className="border-t pt-1">Mchungaji / Mzee</div>
          <div className="border-t pt-1">Katibu wa Baraza</div>
        </div>
      </div>
    </div>
  );
}

function StatItem({
  icon, label, value, tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "blue" | "green" | "amber";
}) {
  const toneMap = {
    blue: "bg-brand-50 border-brand-200 text-brand-800",
    green: "bg-emerald-50 border-emerald-200 text-emerald-800",
    amber: "bg-amber-50 border-amber-200 text-amber-800",
  };
  return (
    <div className={`rounded-xl border p-3 shadow-sm ${toneMap[tone]}`}>
      <div className="flex items-center gap-2 text-xs font-medium opacity-80">
        {icon}
        <span>{label}</span>
      </div>
      <div className="text-lg font-bold mt-1">{value}</div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: number }) {
  return (
    <tr className="hover:bg-brand-50/40 transition-colors">
      <td className="p-3 text-slate-700">{label}</td>
      <td className="p-3 text-right font-medium text-slate-800">{money(value)}</td>
    </tr>
  );
}