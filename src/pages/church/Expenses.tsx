import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiTrendingDown, FiPlus, FiSearch, FiCalendar, FiBriefcase,
  FiCreditCard, FiDollarSign, FiInbox, FiFileText,
  FiRefreshCw, FiLoader, FiAlertCircle, FiInfo,
} from "react-icons/fi";
import { api } from "../../lib/api";
import { money, currentMonth } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Department = {
  id: string;
  name: string;
  description: string;
  is_auto_sadaka: boolean;
};

type Church = {
  id: string;
  name: string;
  code: string;
};

type Expense = {
  id: string;
  church: string;
  date: string;
  month: string;
  department: string;
  amount: string | number;
  reason: string;
  voucher_no?: string;
  payment_method: "BANK" | "CASH";
  requested_by?: string | null;
  approved_by?: string | null;
};

// ============================================================
// SAFE FETCH
// ============================================================
async function safeGet<T>(url: string, config?: any): Promise<T[]> {
  try {
    const { data } = await api.get(url, config);
    if (Array.isArray(data)) return data as T[];
    if (data?.results && Array.isArray(data.results)) return data.results as T[];
    return [];
  } catch (err: any) {
    if ([401, 403, 404].includes(err?.response?.status)) {
      console.warn(`[Expenses] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function Expenses() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );

  const [q, setQ] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [deptId, setDeptId] = useState("");

  // ============================================================
  // LOAD
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");
    setWarnings([]);

    const params: any = {};
    if (activeChurchId) params.church = activeChurchId;
    if (month) params.month = month;

    const [c, d, e] = await Promise.allSettled([
      safeGet<Church>("/churches/"),
      safeGet<Department>("/departments/"),
      safeGet<Expense>("/expenses/", { params }),
    ]);

    const warns: string[] = [];

    if (c.status === "fulfilled") {
      setChurches(c.value);
      if (!activeChurchId && c.value.length > 0) {
        const first = c.value[0].id;
        setActiveChurchId(first);
        localStorage.setItem("lcts:activeChurchId", first);
      }
    } else {
      setChurches([]);
      warns.push("Makanisa hayakupatikana.");
    }

    if (d.status === "fulfilled") setDepartments(d.value);
    else {
      setDepartments([]);
      warns.push("Idara hazikupatikana.");
    }

    if (e.status === "fulfilled") setExpenses(e.value);
    else {
      setExpenses([]);
      warns.push("Matumizi hayakupatikana.");
    }

    if (warns.length) setWarnings(warns);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChurchId, month]);

  // ============================================================
  // COMPUTE
  // ============================================================
  const activeChurch = useMemo(
    () => churches.find((c) => c.id === activeChurchId) || churches[0],
    [churches, activeChurchId]
  );

  const months = useMemo(
    () => Array.from(new Set(expenses.map((x) => x.month))).sort().reverse(),
    [expenses]
  );

  const filtered = useMemo(() => {
    return expenses
      .filter((x) => {
        const matchesMonth = !month || x.month === month;
        const matchesDept = !deptId || x.department === deptId;
        const matchesQ =
          !q ||
          (x.reason || "").toLowerCase().includes(q.toLowerCase()) ||
          (x.voucher_no || "").toLowerCase().includes(q.toLowerCase());
        return matchesMonth && matchesDept && matchesQ;
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [expenses, q, month, deptId]);

  const total = filtered.reduce((s, x) => s + Number(x.amount), 0);
  const cashTotal = filtered
    .filter((x) => x.payment_method === "CASH")
    .reduce((s, x) => s + Number(x.amount), 0);
  const bankTotal = filtered
    .filter((x) => x.payment_method === "BANK")
    .reduce((s, x) => s + Number(x.amount), 0);

  const manualDepartments = departments.filter((d) => !d.is_auto_sadaka);
  const getDeptName = (id: string) =>
    departments.find((d) => d.id === id)?.name || id;

  // ============================================================
  // LOADING
  // ============================================================
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia matumizi...
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiTrendingDown className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">
              Matumizi — {activeChurch?.name || "Kanisa"}
            </h1>
            <p className="text-xs text-slate-500">
              {filtered.length} rekodi · Jumla: {money(total)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs"
          >
            <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <Link
            to="/church/expenses/new"
            className="btn-primary inline-flex items-center gap-1.5 w-fit"
          >
            <FiPlus size={16} /> Ongeza Matumizi
          </Link>
        </div>
      </div>

      {/* WARNINGS */}
      {warnings.length > 0 && (
        <div className="flex items-start gap-2 bg-amber-50 text-amber-800 text-sm px-3 py-2 rounded-lg border border-amber-200">
          <FiInfo size={16} className="mt-0.5 shrink-0" />
          <div>
            <div className="font-semibold">Baadhi ya data haikupatikana:</div>
            <ul className="list-disc list-inside mt-1 text-xs">
              {warnings.map((w, i) => <li key={i}>{w}</li>)}
            </ul>
          </div>
        </div>
      )}

      {/* ERROR */}
      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* SUMMARY CARDS */}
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

      {/* FILTERS */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col lg:flex-row gap-2">
        <div className="flex items-center gap-2">
          <FiCalendar className="text-slate-400" size={16} />
          <select
            className="input lg:max-w-[150px]"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            <option value="">Miezi yote</option>
            {months.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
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
            {manualDepartments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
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

      {/* TABLE */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-400">
          <FiInbox size={40} className="mx-auto mb-2 text-slate-300" />
          <p className="text-sm">Hakuna matumizi yaliyorekodiwa.</p>
          <Link
            to="/church/expenses/new"
            className="btn-primary mt-4 inline-flex items-center gap-1"
          >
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
              {filtered.map((x) => (
                <tr key={x.id} className="hover:bg-brand-50/50">
                  <td className="p-3 text-slate-600 whitespace-nowrap">{x.date}</td>
                  <td className="p-3">
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      <FiBriefcase className="text-slate-400" size={13} />
                      {getDeptName(x.department)}
                    </span>
                  </td>
                  <td className="p-3 text-slate-700 max-w-[260px] truncate">
                    {x.reason || "—"}
                  </td>
                  <td className="p-3">
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-mono">
                      <FiFileText size={12} />
                      {x.voucher_no || "—"}
                    </span>
                  </td>
                  <td className="p-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                        x.payment_method === "BANK"
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      }`}
                    >
                      <FiCreditCard size={11} />
                      {x.payment_method}
                    </span>
                  </td>
                  <td className="p-3 text-right font-semibold text-slate-800">
                    {money(x.amount)}
                  </td>
                </tr>
              ))}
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