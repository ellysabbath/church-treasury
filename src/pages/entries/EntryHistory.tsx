import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiClock, FiCalendar, FiRefreshCw, FiLoader, FiAlertCircle,
  FiInfo, FiArrowLeft, FiInbox, FiEye, FiCheckCircle, FiXCircle,
  FiLock,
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

type Me = {
  id: string;
  username: string;
  role?: string;
  church?: string | null;
  church_name?: string | null;
  is_superuser?: boolean;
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
  const status = err?.response?.status;
  if (status === 403) return "Huna ruhusa ya kuona taarifa hizi.";
  if (status === 404) return "Taarifa hazipo.";
  return err?.response?.data?.detail || err?.message || "Imeshindwa kupakia historia.";
}

async function safeGet<T>(url: string, config?: any): Promise<T[]> {
  try {
    const { data } = await api.get(url, config);
    if (Array.isArray(data)) return data as T[];
    if (data?.results && Array.isArray(data.results)) return data.results as T[];
    return [];
  } catch (error: unknown) {
    const status = (error as any)?.response?.status;
    if ([401, 403, 404].includes(status ?? 0)) return [];
    throw error;
  }
}

async function safeGetOne<T>(url: string): Promise<T | null> {
  try {
    const { data } = await api.get(url);
    return data as T;
  } catch {
    return null;
  }
}

const PASTOR_ROLES = new Set(["pastor", "mchungaji", "admin", "superadmin"]);

function isPastorOrAdmin(me: Me | null): boolean {
  if (!me) return false;
  if (me.is_superuser) return true;
  return !!me.role && PASTOR_ROLES.has(me.role);
}

// ============================================================
// MAIN
// ============================================================
export default function EntryHistory() {
  const [me, setMe] = useState<Me | null>(null);
  const [meLoaded, setMeLoaded] = useState(false);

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

  const pastor = isPastorOrAdmin(me);

  // ---------------- LOAD ME ----------------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await safeGetOne<Me>("/auth/me/");
      if (cancelled) return;
      setMe(data);
      setMeLoaded(true);

      // Kama si Mchungaji na ana church, lazima activeChurchId iwe yake
      if (data && !isPastorOrAdmin(data) && data.church) {
        setActiveChurchId(data.church);
        localStorage.setItem("lcts:activeChurchId", data.church);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // ---------------- LOAD ----------------
  const load = async (silent = false) => {
    if (!meLoaded) return;
    if (silent) setRefreshing(true);
    else setLoading(true);

    setErr("");
    setWarnings([]);

    const params: Record<string, string> = {};
    // Mchungaji anaweza kuchagua church; wengine church yao tu
    if (activeChurchId) params.church = activeChurchId;
    if (m) params.month = m;

    try {
      // Churches: Mchungaji anaweza kuona zote; wengine wanaona yao tu
      const churchesUrl = pastor ? "/churches/" : "/churches/?mine=1";
      const [churchResult, entryResult] = await Promise.allSettled([
        safeGet<Church>(churchesUrl),
        safeGet<Entry>("/entries/", { params }),
      ]);

      const newWarnings: string[] = [];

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
        newWarnings.push("Makanisa hayakupatikana.");
      }

      if (entryResult.status === "fulfilled") {
        setEntries(entryResult.value);
      } else {
        setEntries([]);
        newWarnings.push("Maingizo hayakupatikana.");
        setErr(getErrorMessage(entryResult.reason));
      }

      setWarnings(newWarnings);
    } catch (error: unknown) {
      setErr(getErrorMessage(error));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (meLoaded) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChurchId, m, meLoaded]);

  // ---------------- COMPUTED ----------------
  const activeChurch = useMemo(
    () => churches.find((c) => c.id === activeChurchId) || churches[0],
    [churches, activeChurchId]
  );

  const filtered = useMemo(() => {
    return [...entries]
      .filter((e) => !m || e.month === m)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [entries, m]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, e) => ({
        amana: acc.amana + toNumber(e.jumla_amana),
        kanisa: acc.kanisa + toNumber(e.jumla_kanisa),
        yote: acc.yote + toNumber(e.jumla_yote),
        count: acc.count + 1,
      }),
      { amana: 0, kanisa: 0, yote: 0, count: 0 }
    );
  }, [filtered]);

  // ---------------- LOADING ----------------
  if (!meLoaded || (loading && churches.length === 0)) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia historia...
      </div>
    );
  }

  // ---------------- NO CHURCH ----------------
  if (!pastor && me && !me.church) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
        <FiLock size={40} className="mx-auto mb-2 text-slate-300" />
        <p className="text-sm font-medium text-slate-700">
          Akaunti yako haijaunganishwa na kanisa.
        </p>
        <p className="text-xs mt-1">
          Tafadhali wasiliana na Mchungaji au Admin ili uunganishe na kanisa lako.
        </p>
        <Link to="/entries" className="btn mt-4 inline-block">
          Rudi kwenye maingizo
        </Link>
      </div>
    );
  }

  // ---------------- RENDER ----------------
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
              {!pastor && (
                <span className="ml-2 inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <FiLock size={10} /> Kanisa lako tu
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* CHURCH SELECTOR — Mchungaji tu */}
          {pastor && churches.length > 1 && (
            <select
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-700 outline-none"
              value={activeChurchId}
              onChange={(e) => {
                setActiveChurchId(e.target.value);
                localStorage.setItem("lcts:activeChurchId", e.target.value);
              }}
            >
              {churches.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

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
            type="button"
            onClick={() => void load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs"
          >
            <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} /> Refresh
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

      {/* SUMMARY */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Rekodi</div>
            <div className="text-2xl font-bold text-slate-800 mt-1">{totals.count}</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Jumla Amana (A)</div>
            <div className="text-2xl font-bold text-brand-700 mt-1">{money(totals.amana)}</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Jumla Kanisa (B)</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{money(totals.kanisa)}</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Jumla Kuu</div>
            <div className="text-2xl font-bold text-amber-700 mt-1">{money(totals.yote)}</div>
          </div>
        </div>
      )}

      {/* TABLE */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
          <FiInbox size={40} className="mx-auto mb-2 text-slate-300" />
          <p className="text-sm">
            Hakuna maingizo yaliyorekodiwa
            {activeChurch ? ` kwa ${activeChurch.name}` : ""}.
          </p>
          <Link to="/entries/new" className="btn-primary mt-4 inline-flex items-center gap-1">
            + Ongeza Ingizo la Kwanza
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Tarehe</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Sabato</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Amana (A)</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Kanisa (B)</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Jumla</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Risiti</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Hali</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase"></th>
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
                    <Link
                      to={`/entries/${entry.id}`}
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
                <td className="p-3 text-right font-bold text-brand-900">{money(totals.amana)}</td>
                <td className="p-3 text-right font-bold text-emerald-900">{money(totals.kanisa)}</td>
                <td className="p-3 text-right font-bold text-amber-900">{money(totals.yote)}</td>
                <td colSpan={3}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}