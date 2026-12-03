import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiTrendingDown, FiPlus, FiSearch, FiFilter,
  FiCalendar, FiBriefcase, FiCreditCard, FiDollarSign,
  FiInbox, FiFileText,
} from "react-icons/fi";
import { useStore } from "../../lib/useStore";
import { ACCOUNTS } from "../../lib/accounts";
import { money, currentMonth } from "../../lib/format";
import type { Expense } from "../../types";

export default function Expenses() {
  const [expenses] = useStore<Expense[]>("expenses", []);
  const [q, setQ] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [deptId, setDeptId] = useState("");

  const months = useMemo(
    () => Array.from(new Set(expenses.map((x) => x.month))).sort().reverse(),
    [expenses]
  );

  const filtered = useMemo(
    () =>
      expenses
        .filter((x) => {
          const matchesMonth = !month || x.month === month;
          const matchesDept = !deptId || x.departmentId === deptId;
          const matchesQ =
            !q ||
            x.reason.toLowerCase().includes(q.toLowerCase()) ||
            x.voucherNo.toLowerCase().includes(q.toLowerCase());
          return matchesMonth && matchesDept && matchesQ;
        })
        .sort((a, b) => (a.date < b.date ? 1 : -1)),
    [expenses, q, month, deptId]
  );

  const total = filtered.reduce((s, x) => s + x.amount, 0);
  const cashTotal = filtered.filter((x) => x.paymentMethod === "CASH").reduce((s, x) => s + x.amount, 0);
  const bankTotal = filtered.filter((x) => x.paymentMethod === "BANK").reduce((s, x) => s + x.amount, 0);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiTrendingDown className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">Matumizi</h1>
            <p className="text-xs text-slate-500">
              {filtered.length} rekodi · Jumla: {money(total)}
            </p>
          </div>
        </div>
        <Link to="/church/expenses/new" className="btn-primary inline-flex items-center gap-1.5 w-fit">
          <FiPlus size={16} /> Ongeza Matumizi
        </Link>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <SummaryCard
          icon={<FiDollarSign size={18} />}
          label="Jumla ya Matumizi"
          value={money(total)}
          tone="brand"
        />
        <SummaryCard
          icon={<FiCreditCard size={18} />}
          label="Kwa Cash"
          value={money(cashTotal)}
          tone="amber"
        />
        <SummaryCard
          icon={<FiCreditCard size={18} />}
          label="Kwa Benki"
          value={money(bankTotal)}
          tone="blue"
        />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col lg:flex-row gap-2">
        <div className="flex items-center gap-2">
          <FiCalendar className="text-slate-400" size={16} />
          <select
            className="input lg:max-w-[150px]"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            <option value="">Miezi yote</option>
            {months.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <FiBriefcase className="text-slate-400" size={16} />
          <select
            className="input lg:max-w-[200px]"
            value={deptId}
            onChange={(e) => setDeptId(e.target.value)}
          >
            <option value="">Idara zote</option>
            {ACCOUNTS.filter((a) => !a.isAutoSadaka).map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>

        <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3
                        focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
          <FiSearch className="text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tafuta sababu au vocha..."
            className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Table / empty state */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-400">
          <FiInbox size={40} className="mx-auto mb-2 text-slate-300" />
          <p className="text-sm">Hakuna matumizi yaliyorekodiwa.</p>
          <Link to="/church/expenses/new" className="btn-primary mt-4 inline-flex items-center gap-1">
            <FiPlus size={14} /> Ongeza Matumizi ya Kwanza
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">Tarehe</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">Idara</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">Sababu</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">Vocha</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">Njia</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide text-right">Kiasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((x) => {
                const acc = ACCOUNTS.find((a) => a.id === x.departmentId);
                return (
                  <tr key={x.id} className="hover:bg-brand-50/50 transition-colors">
                    <td className="p-3 text-slate-600 whitespace-nowrap">{x.date}</td>
                    <td className="p-3">
                      <span className="inline-flex items-center gap-1.5 text-slate-700">
                        <FiBriefcase className="text-slate-400" size={13} />
                        {acc?.name ?? x.departmentId}
                      </span>
                    </td>
                    <td className="p-3 text-slate-700 max-w-[260px] truncate" title={x.reason}>
                      {x.reason || "—"}
                    </td>
                    <td className="p-3">
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-mono">
                        <FiFileText size={12} />
                        {x.voucherNo || "—"}
                      </span>
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                          x.paymentMethod === "BANK"
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        <FiCreditCard size={11} />
                        {x.paymentMethod}
                      </span>
                    </td>
                    <td className="p-3 text-right font-semibold text-slate-800">
                      {money(x.amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-brand-50">
              <tr>
                <td colSpan={5} className="p-3 font-bold text-brand-900">JUMLA</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  icon, label, value, tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "brand" | "blue" | "amber";
}) {
  const toneMap = {
    brand: "bg-gradient-to-r from-brand-600 to-brand-500 text-white",
    blue: "bg-blue-50 border-blue-200 text-blue-800",
    amber: "bg-amber-50 border-amber-200 text-amber-800",
  };
  return (
    <div className={`rounded-xl shadow-sm p-4 ${toneMap[tone]} ${tone === "brand" ? "" : "border"}`}>
      <div className="flex items-center gap-1.5 text-xs font-medium opacity-80">
        {icon}
        {label}
      </div>
      <div className="text-xl font-bold mt-1">{value}</div>
    </div>
  );
}