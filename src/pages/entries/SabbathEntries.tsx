import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiEye,  FiPlus, FiSearch, FiRefreshCw,
  FiLoader, FiAlertCircle, FiInfo, FiInbox, FiBook,
  FiCalendar, FiCheckCircle, FiXCircle,
} from "react-icons/fi";

import { api } from "../../lib/api";
import { money, dateFmt } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Church = { id: string; name: string; code: string };

type Entry = {
  id: string;
  church: string;
  date: string;
  sabbath_number: number;
  month: string;
  tithe: string | number;
  sadaka_58_sec: string | number;
  camps_sec: string | number;
  sadaka_42_local: string | number;
  majengo_local: string | number;
  camps_local: string | number;
  receipt_no: string;
  closed: boolean;
  jumla_amana: string | number;
  jumla_kanisa: string | number;
  jumla_yote: string | number;
};

// ============================================================
// HELPERS
// ============================================================
function toNumber(value: string | number | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, "").trim());
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function formatMoney(value: string | number): string {
  return money(toNumber(value));
}

function getErrorMessage(error: unknown): string {
  const err = error as any;
  return (
    err?.response?.data?.detail ||
    err?.response?.data?.message ||
    err?.message ||
    "Imeshindwa kupakia taarifa."
  );
}

async function safeGet<T>(url: string, params?: Record<string, string>): Promise<T[]> {
  try {
    const { data } = await api.get(url, params ? { params } : undefined);
    if (Array.isArray(data)) return data as T[];
    if (data?.results && Array.isArray(data.results)) return data.results as T[];
    return [];
  } catch (error: unknown) {
    const status = (error as any)?.response?.status;
    if ([401, 403, 404].includes(status ?? 0)) return [];
    throw error;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function SabbathEntries() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );

  const [q, setQ] = useState("");
  const [month, setMonth] = useState("");

  // ---------------- LOAD ----------------
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    setErr("");
    setWarnings([]);

    const params: Record<string, string> = {};
    if (activeChurchId) params.church = activeChurchId;
    if (month) params.month = month;

    try {
      const [churchResult, entryResult] = await Promise.allSettled([
        safeGet<Church>("/churches/"),
        safeGet<Entry>("/entries/", params),
      ]);

      const warns: string[] = [];

      if (churchResult.status === "fulfilled") {
        const churchData = churchResult.value;
        setChurches(churchData);
        if (!activeChurchId && churchData.length > 0) {
          const firstChurchId = churchData[0].id;
          setActiveChurchId(firstChurchId);
          localStorage.setItem("lcts:activeChurchId", firstChurchId);
        }
      } else {
        setChurches([]);
        warns.push("Makanisa hayakupatikana.");
      }

      if (entryResult.status === "fulfilled") {
        setEntries(entryResult.value);
      } else {
        setEntries([]);
        warns.push("Maingizo hayakupatikana.");
        setErr(getErrorMessage(entryResult.reason));
      }

      setWarnings(warns);
    } catch (error: unknown) {
      setErr(getErrorMessage(error));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChurchId, month]);

  // ---------------- COMPUTED ----------------
  const activeChurch = useMemo(
    () => churches.find((c) => c.id === activeChurchId) || churches[0],
    [churches, activeChurchId]
  );

  const months = useMemo(
    () => Array.from(new Set(entries.map((e) => e.month))).filter(Boolean).sort().reverse(),
    [entries]
  );

  const filtered = useMemo(() => {
    return entries
      .filter((entry) => {
        const matchesMonth = !month || entry.month === month;
        const matchesSearch =
          !q || (entry.receipt_no || "").toLowerCase().includes(q.toLowerCase());
        return matchesMonth && matchesSearch;
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [entries, q, month]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, e) => ({
        amana: acc.amana + toNumber(e.jumla_amana),
        kanisa: acc.kanisa + toNumber(e.jumla_kanisa),
        yote: acc.yote + toNumber(e.jumla_yote),
      }),
      { amana: 0, kanisa: 0, yote: 0 }
    );
  }, [filtered]);

  // ---------------- LOADING ----------------
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia maingizo...
      </div>
    );
  }

  // ---------------- RENDER ----------------
  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiBook size={22} />
          </div>
          <div>
            <h1 className="page-title mb-0">
              Taarifa za Mhazini — {activeChurch?.name || "Kanisa"}
            </h1>
            <p className="text-sm text-slate-500">
              {filtered.length} rekodi · Jumla Kuu: {money(totals.yote)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs"
          >
            <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} /> Refresh
          </button>
          <Link to="/entries/new" className="btn-primary inline-flex items-center gap-1.5">
            <FiPlus size={16} /> Ingizo Jipya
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
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Jumla ya Amana (A)</div>
            <div className="text-2xl font-bold text-brand-700 mt-1">{money(totals.amana)}</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Jumla ya Kanisa (B)</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{money(totals.kanisa)}</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Jumla Kuu (A + B)</div>
            <div className="text-2xl font-bold text-amber-700 mt-1">{money(totals.yote)}</div>
          </div>
        </div>
      )}

      {/* FILTERS */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col lg:flex-row gap-2">
        <div className="flex items-center gap-2">
          <FiCalendar className="text-slate-400" size={16} />
          <select
            className="input lg:max-w-[180px]"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            <option value="">Miezi yote</option>
            {months.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3">
          <FiSearch className="text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tafuta kwa risiti..."
            className="w-full bg-transparent outline-none text-sm px-2 py-2"
          />
        </div>
      </div>

      {/* TABLE */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
          <FiInbox size={40} className="mx-auto mb-2 text-slate-300" />
          <p className="text-sm">Hakuna ingizo bado.</p>
          <Link to="/entries/new" className="btn-primary mt-4 inline-flex items-center gap-1">
            <FiPlus size={14} /> Ongeza Ingizo la Kwanza
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Tarehe</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Sabato</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">A: Amana</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">B: Kanisa</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">C: Jumla</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Risiti</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Hali</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Vitendo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-brand-50/50">
                  <td className="p-3 text-slate-700 whitespace-nowrap">{dateFmt(entry.date)}</td>
                  <td className="p-3 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-brand-100 text-brand-700 text-xs font-bold">
                      {entry.sabbath_number}
                    </span>
                  </td>
                  <td className="p-3 text-right font-medium text-slate-800">
                    {formatMoney(entry.jumla_amana)}
                  </td>
                  <td className="p-3 text-right font-medium text-emerald-700">
                    {formatMoney(entry.jumla_kanisa)}
                  </td>
                  <td className="p-3 text-right font-bold text-slate-900">
                    {formatMoney(entry.jumla_yote)}
                  </td>
                  <td className="p-3 text-slate-500 font-mono text-xs">{entry.receipt_no || "—"}</td>
                  <td className="p-3 text-center">
                    {entry.closed ? (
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
                    <div className="flex items-center justify-center gap-1">
                      <Link
                        className="btn inline-flex items-center gap-1 text-xs"
                        to={`/entries/${entry.id}`}
                      >
                        <FiEye size={12} /> Fungua
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-brand-50">
              <tr>
                <td colSpan={2} className="p-3 font-bold text-brand-900">JUMLA</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(totals.amana)}</td>
                <td className="p-3 text-right font-bold text-emerald-900">{money(totals.kanisa)}</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(totals.yote)}</td>
                <td colSpan={3}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}