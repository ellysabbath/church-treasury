import { useMemo, useState } from "react";
import {
  FiGift, FiCalendar, FiSearch, FiInbox,
  FiFilter, FiDollarSign, FiTag,
} from "react-icons/fi";
import { useStore } from "../../lib/useStore";
import { money, currentMonth } from "../../lib/format";
import type { SabbathEntry } from "../../types";

type Row = {
  id: string;
  month: string;
  name: string;
  amount: number;
};

export default function SecSpecialOfferings() {
  const [entries] = useStore<SabbathEntry[]>("entries", []);
  const [month, setMonth] = useState(currentMonth());
  const [q, setQ] = useState("");

  const allRows: Row[] = useMemo(() => {
    const rows: Row[] = [];
    entries.forEach((e) =>
      e.specialOfferings.forEach((s, i) =>
        rows.push({
          id: `${e.id}-${i}`,
          month: e.month,
          name: s.name || "Bila jina",
          amount: s.amount,
        })
      )
    );
    return rows.sort((a, b) => (a.month < b.month ? 1 : -1));
  }, [entries]);

  const months = useMemo(
    () => Array.from(new Set(allRows.map((r) => r.month))).sort().reverse(),
    [allRows]
  );

  const filtered = useMemo(
    () =>
      allRows.filter((r) => {
        const matchesMonth = !month || r.month === month;
        const matchesQ = !q || r.name.toLowerCase().includes(q.toLowerCase());
        return matchesMonth && matchesQ;
      }),
    [allRows, month, q]
  );

  const grandTotal = useMemo(
    () => filtered.reduce((s, r) => s + r.amount, 0),
    [filtered]
  );

  const totalFor = (m: string) =>
    allRows.filter((r) => r.month === m).reduce((s, r) => s + r.amount, 0);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <div className="flex items-center gap-2">
          <FiGift className="text-brand-600" size={22} />
          <h1 className="page-title mb-0">Sadaka Maalum za SEC</h1>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-lg px-2.5 py-1 w-fit">
          <FiTag size={14} />
          {filtered.length} rekodi
        </span>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col sm:flex-row gap-2">
        <div className="flex items-center gap-2">
          <FiCalendar className="text-slate-400" size={16} />
          <select
            className="input sm:max-w-[180px]"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            <option value="">Miezi yote</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {m} — {money(totalFor(m))}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3
                        focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
          <FiSearch className="text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tafuta jina la sadaka..."
            className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-4">
          <div className="text-xs opacity-90 flex items-center gap-1">
            <FiDollarSign size={14} /> Jumla ya Sadaka Maalum
          </div>
          <div className="text-2xl font-bold mt-1">{money(grandTotal)}</div>
          <div className="text-[11px] opacity-80 mt-0.5">
            {month ? `Mwezi: ${month}` : "Miezi yote"}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <FiGift size={14} /> Aina za Sadaka
          </div>
          <div className="text-2xl font-bold mt-1 text-slate-800">
            {new Set(filtered.map((r) => r.name)).size}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <FiFilter size={14} /> Rekodi
          </div>
          <div className="text-2xl font-bold mt-1 text-slate-800">{filtered.length}</div>
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-400">
          <FiInbox size={40} className="mx-auto mb-2 text-slate-300" />
          <p className="text-sm">Hakuna sadaka maalum zilizorekodiwa.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">Mwezi</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">Jina</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide text-right">Kiasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-brand-50/50 transition-colors">
                  <td className="p-3 text-slate-600 whitespace-nowrap">{r.month}</td>
                  <td className="p-3">
                    <span className="inline-flex items-center gap-1.5 text-slate-800 font-medium">
                      <FiGift className="text-brand-500" size={14} />
                      {r.name}
                    </span>
                  </td>
                  <td className="p-3 text-right font-semibold text-slate-800">
                    {money(r.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-brand-50">
              <tr>
                <td colSpan={2} className="p-3 font-bold text-brand-900">JUMLA</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(grandTotal)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}