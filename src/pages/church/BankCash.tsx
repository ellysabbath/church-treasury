import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiDollarSign, FiCreditCard, FiCalendar, FiRefreshCw,
  FiLoader, FiAlertCircle, FiInfo,
  FiArrowLeft, FiInbox,
} from "react-icons/fi";
import { api } from "../../lib/api";
import StatCard from "../../components/StatCard";
import { money, currentMonth } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Church = {
  id: string;
  name: string;
  code: string;
};

type Expense = {
  id: string;
  church: string;
  month: string;
  date: string;
  amount: string | number;
  payment_method: "BANK" | "CASH";
  department: string;
  reason: string;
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
      console.warn(`[BankCash] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function BankCash() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );
  const [month, setMonth] = useState(currentMonth());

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

    const [c, e] = await Promise.allSettled([
      safeGet<Church>("/churches/"),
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

  const me = useMemo(
    () => expenses.filter((x) => x.month === month),
    [expenses, month]
  );

  const cash = useMemo(
    () =>
      me
        .filter((x) => x.payment_method === "CASH")
        .reduce((s, x) => s + Number(x.amount), 0),
    [me]
  );

  const bank = useMemo(
    () =>
      me
        .filter((x) => x.payment_method === "BANK")
        .reduce((s, x) => s + Number(x.amount), 0),
    [me]
  );

  const total = cash + bank;

  // ============================================================
  // LOADING
  // ============================================================
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia data...
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-4">
      {/* BREADCRUMB */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link
          to="/church/expenses"
          className="inline-flex items-center gap-1 hover:text-brand-600"
        >
          <FiArrowLeft size={14} /> Matumizi
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-700 font-medium">Benki vs Mkononi</span>
      </div>

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiDollarSign size={22} />
          </div>
          <div>
            <h1 className="page-title mb-0">
              Fedha Benki vs Mkononi
            </h1>
            <p className="text-sm text-slate-500">
              {activeChurch?.name || "Kanisa"} · Mwezi: {month}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1">
            <FiCalendar className="text-slate-400" size={14} />
            <input
              type="month"
              className="bg-transparent outline-none text-sm text-slate-700"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs"
          >
            <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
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
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <StatCard label="Matumizi kwa Cash" value={money(cash)} tone="yellow" />
        <StatCard label="Matumizi kwa Benki" value={money(bank)} tone="blue" />
        <StatCard label="Jumla ya Matumizi" value={money(total)} tone="red" />
      </div>

      {/* DETAILED BREAKDOWN */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* CASH */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <FiCreditCard className="text-amber-700" size={20} />
            <h2 className="font-semibold text-amber-900">Fedha Mkononi (Cash)</h2>
          </div>
          <div className="text-3xl font-bold text-amber-900">{money(cash)}</div>
          <div className="text-xs text-amber-700 mt-1">
            {me.filter((x) => x.payment_method === "CASH").length} rekodi
          </div>
        </div>

        {/* BANK */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <FiCreditCard className="text-blue-700" size={20} />
            <h2 className="font-semibold text-blue-900">Fedha Benki (Bank)</h2>
          </div>
          <div className="text-3xl font-bold text-blue-900">{money(bank)}</div>
          <div className="text-xs text-blue-700 mt-1">
            {me.filter((x) => x.payment_method === "BANK").length} rekodi
          </div>
        </div>
      </div>

      {/* TRANSACTIONS TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 bg-brand-50 flex items-center justify-between">
          <h2 className="font-semibold text-brand-800 text-sm">
            Miamala ya Mwezi — {month}
          </h2>
          <span className="text-xs text-slate-500">{me.length} rekodi</span>
        </div>

        {me.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            <FiInbox size={32} className="mx-auto mb-2 text-slate-300" />
            <p className="text-sm">Hakuna miamala kwa mwezi huu.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left">
                <tr>
                  <th className="p-3 font-semibold text-slate-700 text-xs uppercase">Tarehe</th>
                  <th className="p-3 font-semibold text-slate-700 text-xs uppercase">Sababu</th>
                  <th className="p-3 font-semibold text-slate-700 text-xs uppercase">Njia</th>
                  <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">Kiasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {me
                  .slice()
                  .sort((a, b) => (a.date < b.date ? 1 : -1))
                  .map((x) => (
                    <tr key={x.id} className="hover:bg-brand-50/50">
                      <td className="p-3 text-slate-600 whitespace-nowrap">{x.date}</td>
                      <td className="p-3 text-slate-700 max-w-[260px] truncate">
                        {x.reason || "—"}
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
                  <td colSpan={3} className="p-3 font-bold text-brand-900">
                    JUMLA
                  </td>
                  <td className="p-3 text-right font-bold text-brand-900">
                    {money(total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* INFO */}
      <div className="flex items-start gap-2 bg-brand-50 text-brand-800 text-sm px-3 py-2 rounded-lg border border-brand-200">
        <FiInfo size={16} className="mt-0.5 shrink-0" />
        <span>
          Ukurasa huu unaonyesha mgawanyo wa matumizi kati ya <b>Cash</b> na{" "}
          <b>Benki</b> kwa mwezi uliochaguliwa. Tumia kichujio cha mwezi juu
          kubadilisha.
        </span>
      </div>
    </div>
  );
}