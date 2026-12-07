import { useEffect, useMemo, useState } from "react";
import {
  FiPieChart, FiCalendar, FiPrinter, FiCheckCircle, FiAlertCircle, FiClock,
  FiDollarSign, FiGift, FiTrendingUp, FiRefreshCw, FiLoader, FiInfo,
} from "react-icons/fi";
import { FaCampground } from "react-icons/fa6";
import { api } from "../../lib/api";
import { money } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Church = {
  id: string;
  name: string;
  code: string;
  address: string;
};

type Entry = {
  id: string;
  church: string;
  month: string;
  date: string;
  tithe: string | number;
  sadaka_total: string | number;
  camps_sec: string | number;
  special_offerings?: { id: string; name: string; amount: string | number }[];
};

type Report = {
  id: string;
  church: string | null;
  type: string;
  month: string;
  submitted: boolean;
  submitted_at: string | null;
  generated_at: string;
  pdf_url: string | null;
  excel_url: string | null;
  payload: any;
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
      console.warn(`[SecMonthlyReport] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// BREAKDOWN
// ============================================================
function secBreakdown(entries: Entry[]) {
  let tithe = 0;
  let sadakaSEC = 0;
  let camps = 0;
  let specials = 0;

  for (const e of entries) {
    tithe += Number(e.tithe);
    sadakaSEC += Number(e.sadaka_total) * 0.5;
    camps += Number(e.camps_sec);
    specials += (e.special_offerings || []).reduce(
      (s, x) => s + Number(x.amount),
      0
    );
  }

  return {
    tithe,
    sadakaSEC,
    camps,
    specials,
    total: tithe + sadakaSEC + camps + specials,
  };
}

// ============================================================
// MAIN
// ============================================================
export default function SecMonthlyReport() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );
  const [m, setM] = useState(new Date().toISOString().slice(0, 7));

  // ============================================================
  // LOAD
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");
    setWarnings([]);

    const params: any = { month: m };
    if (activeChurchId) params.church = activeChurchId;

    const reportParams: any = { type: "SEC_AMANA", month: m };
    if (activeChurchId) reportParams.church = activeChurchId;

    const [c, e, r] = await Promise.allSettled([
      safeGet<Church>("/churches/"),
      safeGet<Entry>("/entries/", { params }),
      safeGet<Report>("/reports/", { params: reportParams }),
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

    if (r.status === "fulfilled") setReports(r.value);
    else {
      setReports([]);
      warns.push("Ripoti hazikupatikana.");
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

  const b = useMemo(
    () => secBreakdown(entries.filter((e) => e.month === m)),
    [entries, m]
  );

  const monthReport = useMemo(
    () => reports.find((r) => r.type === "SEC_AMANA" && r.month === m),
    [reports, m]
  );

  const submitted = monthReport?.submitted ?? false;
  const sabbaths = entries.filter((e) => e.month === m).length;

  // ============================================================
  // LOADING
  // ============================================================
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia ripoti...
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
          <FiPieChart className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">SEC Monthly Report</h1>
            <p className="text-xs text-slate-500">
              {activeChurch?.name || "Kanisa"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1 text-xs"
          >
            <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button className="btn inline-flex items-center gap-1" onClick={() => window.print()}>
            <FiPrinter size={14} /> Chapisha / PDF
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

      {/* MONTH PICKER + STATUS */}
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
              <FiCheckCircle size={14} /> Imewasilishwa
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-lg font-medium">
              <FiClock size={14} /> Inasubiri
            </span>
          )}
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatItem icon={<FiDollarSign size={18} />} label="Zaka" value={money(b.tithe)} />
        <StatItem icon={<FiTrendingUp size={18} />} label="Sadaka 50%" value={money(b.sadakaSEC)} />
        <StatItem icon={<FaCampground size={18} />} label="Makambi" value={money(b.camps)} />
        <StatItem icon={<FiGift size={18} />} label="Sadaka Maalum" value={money(b.specials)} />
      </div>

      {/* GRAND TOTAL */}
      <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-5">
        <div className="text-sm opacity-90">Jumla Kuu ya Amana (SEC)</div>
        <div className="text-3xl font-bold mt-1">{money(b.total)}</div>
        <div className="text-xs opacity-80 mt-1">
          Sabato: {sabbaths} · Mwezi: {m}
        </div>
      </div>

      {/* BREAKDOWN TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <tbody className="divide-y divide-slate-100">
            <Row label="Zaka (100% inaenda SEC)" value={money(b.tithe)} />
            <Row label="Sadaka 50% (sehemu ya SEC)" value={money(b.sadakaSEC)} />
            <Row label="Makambi ya SEC" value={money(b.camps)} />
            <Row label="Sadaka Maalum" value={money(b.specials)} />
            <tr className="bg-brand-50">
              <td className="p-3 font-bold text-brand-900">JUMLA KUU</td>
              <td className="p-3 text-right font-bold text-brand-900">{money(b.total)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* SIGNATURES — print only */}
      <div className="hidden print:block mt-10">
        <div className="text-center text-xs mb-6">
          <div className="font-bold text-base">{activeChurch?.name || "Kanisa"}</div>
          <div>{activeChurch?.address || ""}</div>
          <div>SEC Monthly Report · {m}</div>
        </div>
        <div className="grid grid-cols-3 gap-6 text-xs text-center">
          <div className="border-t pt-1">Mweka Hazina</div>
          <div className="border-t pt-1">Mchungaji</div>
          <div className="border-t pt-1">Katibu</div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// SUB-COMPONENTS
// ============================================================
function StatItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span className="text-brand-600">{icon}</span>
        {label}
      </div>
      <div className="text-lg font-bold mt-1 text-slate-800">{value}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <tr className="hover:bg-brand-50/40 transition-colors">
      <td className="p-3 text-slate-700">{label}</td>
      <td className="p-3 text-right font-medium text-slate-800">{value}</td>
    </tr>
  );
}