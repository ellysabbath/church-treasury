import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiTrendingDown, FiPlus, FiSearch, FiCalendar, FiBriefcase,
  FiCreditCard, FiDollarSign, FiInbox, FiFileText,
} from "react-icons/fi";
import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { ACCOUNTS } from "../../lib/accounts";
import { money, currentMonth } from "../../lib/format";
import type { Expense } from "../../types";

export default function Expenses() {
  const [church] = useActiveChurch();
  const [all] = useStore<Expense[]>("expenses", []);
  const expenses = all.filter((e) => e.churchId === church.id);
  const [q, setQ] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [deptId, setDeptId] = useState("");

  const months = useMemo(() => Array.from(new Set(expenses.map((x) => x.month))).sort().reverse(), [expenses]);

  const filtered = useMemo(
    () =>
      expenses
        .filter((x) => {
          const matchesMonth = !month || x.month === month;
          const matchesDept = !deptId || x.departmentId === deptId;
          const matchesQ = !q || x.reason.toLowerCase().includes(q.toLowerCase()) || x.voucherNo.toLowerCase().includes(q.toLowerCase());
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
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiTrendingDown className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">Matumizi — {church.name}</h1>
            <p className="text-xs text-slate-500">{filtered.length} rekodi · Jumla: {money(total)}</p>
          </div>
        </div>
        <Link to="/church/expenses/new" className="btn-primary inline-flex items-center gap-1.5 w-fit">
          <FiPlus size={16} /> Ongeza Matumizi
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium opacity-80">
            <FiDollarSign size={18} /> Jumla
          </div>
          <div className="text-xl font-bold mt-1">{money(total)}</div>
        </div>
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl shadow-sm p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium opacity-80">
            <FiCreditCard size={18} /> Cash
          </div>
          <div className="text-xl font-bold mt-1">{money(cashTotal)}</div>
        </div>
        <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-xl shadow-sm p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium opacity-80">
            <FiCreditCard size={18} /> Benki
          </div>
          <div className="text-xl font-bold mt-1">{money(bankTotal)}</div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col lg:flex-row gap-2">
        <div className="flex items-center gap-2">
          <FiCalendar className="text-slate-400" size={16} />
          <select className="input lg:max-w-[150px]" value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">Miezi yote</option>
            {months.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <FiBriefcase className="text-slate-400" size={16} />
          <select className="input lg:max-w-[200px]" value={deptId} onChange={(e) => setDeptId(e.target.value)}>
            <option value="">Idara zote</option>
            {ACCOUNTS.filter((a) => !a.isAutoSadaka).map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
          <FiSearch className="text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tafuta sababu au vocha..."
            className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
          />
        </div>
      </div>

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
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Tarehe</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Idara</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Sababu</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Vocha</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Njia</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Kiasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((x) => {
                const acc = ACCOUNTS.find((a) => a.id === x.departmentId);
                return (
                  <tr key={x.id} className="hover:bg-brand-50/50">
                    <td className="p-3 text-slate-600 whitespace-nowrap">{x.date}</td>
                    <td className="p-3">
                      <span className="inline-flex items-center gap-1.5 text-slate-700">
                        <FiBriefcase className="text-slate-400" size={13} />
                        {acc?.name ?? x.departmentId}
                      </span>
                    </td>
                    <td className="p-3 text-slate-700 max-w-[260px] truncate">{x.reason || "—"}</td>
                    <td className="p-3">
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-mono">
                        <FiFileText size={12} />
                        {x.voucherNo || "—"}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${x.paymentMethod === "BANK" ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                        <FiCreditCard size={11} />
                        {x.paymentMethod}
                      </span>
                    </td>
                    <td className="p-3 text-right font-semibold text-slate-800">{money(x.amount)}</td>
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