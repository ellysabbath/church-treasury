import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiClock, FiCalendar, FiRefreshCw, FiLoader,
  FiAlertCircle, FiInfo, FiArrowLeft, FiInbox,
  FiEye, FiCheckCircle, FiXCircle,
} from "react-icons/fi";
import { api } from "../../lib/api";
import { money, dateFmt } from "../../lib/format";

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
  date: string;
  sabbath_number: number;
  month: string;
  tithe: string | number;
  sadaka_total: string | number;
  camps_sec: string | number;
  camps_local: string | number;
  receipt_no: string;
  entered_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  closed: boolean;
  special_offerings?: { id: string; name: string; amount: string | number }[];
  dept_incomes?: { department: string; amount: string | number }[];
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
      console.warn(`[EntryHistory] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function EntryHistory() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );
  const [m, setM] = useState("");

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
    if (m) params.month = m;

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
  }, [activeChurchId, m]);

  // ============================================================
  // COMPUTE
  // ============================================================
  const activeChurch = useMemo(
    () => churches.find((c) => c.id === activeChurchId) || churches[0],
    [churches, activeChurchId]
  );

  const filtered = useMemo(() => {
    let list = entries;
    if (m) list = list.filter((e) => e.month === m);
    return list.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [entries, m]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, e) => ({
        tithe: acc.tithe + Number(e.tithe),
        sadaka: acc.sadaka + Number(e.sadaka_total),
        count: acc.count + 1,
      }),
      { tithe: 0, sadaka: 0, count: 0 }
    );
  }, [filtered]);

  // ============================================================
  // LOADING
  // ============================================================
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia historia...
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
        <Link to="/entries" className="inline-flex items-center gap-1 hover:text-brand-600">
          <FiArrowLeft size={14} /> Maingizo
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-700 font-medium">Historia</span>
      </div>

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiClock size={22} />
          </div>
          <div>
            <h1 className="page-title mb-0">Historia ya Maingizo</h1>
            <p className="text-sm text-slate-500">
              {activeChurch?.name || "Kanisa"} · {filtered.length} rekodi
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1">
            <FiCalendar className="text-slate-400" size={14} />
            <input
              type="month"
              className="bg-transparent outline-none text-sm text-slate-700"
              value={m}
              onChange={(e) => setM(e.target.value)}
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
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Rekodi</div>
            <div className="text-2xl font-bold text-slate-800 mt-1">{totals.count}</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Jumla ya Zaka</div>
            <div className="text-2xl font-bold text-brand-700 mt-1">{money(totals.tithe)}</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Jumla ya Sadaka</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{money(totals.sadaka)}</div>
          </div>
        </div>
      )}

      {/* TABLE */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
          <FiInbox size={40} className="mx-auto mb-2 text-slate-300" />
          <p className="text-sm">Hakuna maingizo yaliyorekodiwa.</p>
          <Link to="/entries/new" className="btn-primary mt-4 inline-flex items-center gap-1">
            Ongeza Ingizo la Kwanza
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Tarehe</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Sabato</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Zaka</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Sadaka</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Risiti</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Hali</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((e) => (
                <tr key={e.id} className="hover:bg-brand-50/50">
                  <td className="p-3 text-slate-700 whitespace-nowrap">
                    {dateFmt(e.date)}
                  </td>
                  <td className="p-3 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-brand-100 text-brand-700 text-xs font-bold">
                      {e.sabbath_number}
                    </span>
                  </td>
                  <td className="p-3 text-right font-medium text-slate-800">
                    {money(e.tithe)}
                  </td>
                  <td className="p-3 text-right font-medium text-slate-800">
                    {money(e.sadaka_total)}
                  </td>
                  <td className="p-3 text-slate-500 font-mono text-xs">
                    {e.receipt_no || "—"}
                  </td>
                  <td className="p-3 text-center">
                    {e.closed ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200">
                        <FiCheckCircle size={11} /> Imefungwa
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-amber-50 text-amber-700 border-amber-200">
                        <FiXCircle size={11} /> Wazi
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    <Link
                      to={`/entries/${e.id}`}
                      className="btn inline-flex items-center gap-1 text-xs"
                    >
                      <FiEye size={12} /> Fungua
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-brand-50">
              <tr>
                <td colSpan={2} className="p-3 font-bold text-brand-900">JUMLA</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(totals.tithe)}</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(totals.sadaka)}</td>
                <td colSpan={3}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}