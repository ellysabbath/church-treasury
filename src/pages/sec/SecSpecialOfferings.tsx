import { useEffect, useMemo, useState } from "react";
import {
  FiGift, FiCalendar, FiSearch, FiInbox, FiFilter,
  FiDollarSign, FiTag, FiRefreshCw, FiLoader,
  FiAlertCircle, FiInfo,
} from "react-icons/fi";
import { api } from "../../lib/api";
import { money, currentMonth } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Church = {
  id: string;
  name: string;
  code: string;
};

type Entry = {
  id: string;
  church: string;
  month: string;
  date: string;
  special_offerings?: {
    id: string;
    name: string;
    amount: string | number;
  }[];
};

type Row = {
  id: string;
  month: string;
  name: string;
  amount: number;
  date?: string;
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
      console.warn(`[SecSpecialOfferings] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function SecSpecialOfferings() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );

  const [month, setMonth] = useState(currentMonth());
  const [q, setQ] = useState("");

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

    const [c, e] = await Promise.allSettled([
      safeGet<Church>("/churches/"),
      safeGet<Entry>("/entries/", { params }),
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

    if (e.status === "fulfilled") setEntries(e.value);
    else {
      setEntries([]);
      warns.push("Maingizo hayakupatikana.");
    }

    if (warns.length) setWarnings(warns);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChurchId]);

  // ============================================================
  // COMPUTE
  // ============================================================
  const activeChurch = useMemo(
    () => churches.find((c) => c.id === activeChurchId) || churches[0],
    [churches, activeChurchId]
  );

  const allRows: Row[] = useMemo(() => {
    const rows: Row[] = [];
    entries.forEach((e) =>
      (e.special_offerings || []).forEach((s, i) =>
        rows.push({
          id: `${e.id}-${i}`,
          month: e.month,
          name: s.name || "Bila jina",
          amount: Number(s.amount),
          date: e.date,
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
        const matchesQ =
          !q || r.name.toLowerCase().includes(q.toLowerCase());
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

  const uniqueNames = useMemo(
    () => new Set(filtered.map((r) => r.name)).size,
    [filtered]
  );

  // ============================================================
  // LOADING
  // ============================================================
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia sadaka maalum...
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <div className="flex items-center gap-2">
          <FiGift className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">Sadaka Maalum za SEC</h1>
            <p className="text-xs text-slate-500">
              {activeChurch?.name || "Kanisa"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-lg px-2.5 py-1 w-fit">
            <FiTag size={14} /> {filtered.length} rekodi
          </span>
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

      {/* FILTERS */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col sm:flex-row gap-2">
        <div className="flex items-center gap-2">
          <FiCalendar className="text-slate-400" size={16} />
          <select
            className="input sm:max-w-[220px]"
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
        <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
          <FiSearch className="text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tafuta jina la sadaka..."
            className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* SUMMARY CARDS */}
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
            {uniqueNames}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <FiFilter size={14} /> Rekodi
          </div>
          <div className="text-2xl font-bold mt-1 text-slate-800">
            {filtered.length}
          </div>
        </div>
      </div>

      {/* TABLE */}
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
                <td className="p-3 text-right font-bold text-brand-900">
                  {money(grandTotal)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}