import { useEffect, useMemo, useState } from "react";
import {
  FiFileText,  FiCheckCircle, FiXCircle,
  FiRefreshCw, FiLoader, FiAlertCircle, FiInfo,
  FiDownload, FiInbox,
} from "react-icons/fi";
import { api } from "../../lib/api";
import { money } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Church = {
  id: string;
  name: string;
  code: string;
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
      console.warn(`[SecSubmissions] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function SecSubmissions() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );

  // ============================================================
  // LOAD
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");
    setWarnings([]);

    const params: any = { type: "SEC_AMANA" };
    if (activeChurchId) params.church = activeChurchId;

    const [c, r] = await Promise.allSettled([
      safeGet<Church>("/churches/"),
      safeGet<Report>("/reports/", { params }),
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
  }, [activeChurchId]);

  // ============================================================
  // COMPUTE
  // ============================================================
  const activeChurch = useMemo(
    () => churches.find((c) => c.id === activeChurchId) || churches[0],
    [churches, activeChurchId]
  );

  const list = useMemo(
    () =>
      reports
        .filter((r) => r.type === "SEC_AMANA")
        .sort((a, b) => (a.month < b.month ? 1 : -1)),
    [reports]
  );

  const totals = useMemo(() => {
    const submitted = list.filter((r) => r.submitted);
    const notSubmitted = list.filter((r) => !r.submitted);
    const totalAmount = list.reduce(
      (s, r) => s + Number(r.payload?.total ?? 0),
      0
    );
    const submittedAmount = submitted.reduce(
      (s, r) => s + Number(r.payload?.total ?? 0),
      0
    );
    return {
      count: list.length,
      submittedCount: submitted.length,
      notSubmittedCount: notSubmitted.length,
      totalAmount,
      submittedAmount,
    };
  }, [list]);

  // ============================================================
  // LOADING
  // ============================================================
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia SEC submissions...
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
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiFileText size={22} />
          </div>
          <div>
            <h1 className="page-title mb-0">SEC Submissions</h1>
            <p className="text-sm text-slate-500">
              {activeChurch?.name || "Kanisa"} · {list.length} ripoti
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
      {list.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-4">
            <div className="text-xs opacity-90">Jumla ya Amana</div>
            <div className="text-2xl font-bold mt-1">{money(totals.totalAmount)}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <FiCheckCircle size={14} className="text-emerald-600" /> Zilizowasilishwa
            </div>
            <div className="text-2xl font-bold mt-1 text-emerald-700">{totals.submittedCount}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <FiXCircle size={14} className="text-red-600" /> Hazijawasilishwa
            </div>
            <div className="text-2xl font-bold mt-1 text-red-700">{totals.notSubmittedCount}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <div className="text-xs text-slate-500">Jumla ya Ripoti</div>
            <div className="text-2xl font-bold mt-1 text-slate-800">{totals.count}</div>
          </div>
        </div>
      )}

      {/* TABLE */}
      {list.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
          <FiInbox size={40} className="mx-auto mb-2 text-slate-300" />
          <p className="text-sm">Hakuna SEC submission bado.</p>
          <p className="text-xs text-slate-400 mt-1">
            Ripoti zitatengenezwa kiotomatiki kila mwezi.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Mwezi</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Kiasi</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Ilitumwa</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Hali</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Vitendo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((r) => (
                <tr key={r.id} className="hover:bg-brand-50/50">
                  <td className="p-3 text-slate-700 font-medium">{r.month}</td>
                  <td className="p-3 text-right font-semibold text-slate-800">
                    {money(r.payload?.total ?? 0)}
                  </td>
                  <td className="p-3 text-slate-500 whitespace-nowrap">
                    {r.submitted_at?.slice(0, 10) ?? "—"}
                  </td>
                  <td className="p-3">
                    {r.submitted ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200">
                        <FiCheckCircle size={11} /> Imewasilishwa
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-red-50 text-red-700 border-red-200">
                        <FiXCircle size={11} /> Haijawasilishwa
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-center gap-1">
                      {r.pdf_url && (
                        <a
                          href={r.pdf_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn inline-flex items-center gap-1 text-xs"
                          title="Pakua PDF"
                        >
                          <FiDownload size={12} /> PDF
                        </a>
                      )}
                      {r.excel_url && (
                        <a
                          href={r.excel_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn inline-flex items-center gap-1 text-xs"
                          title="Pakua Excel"
                        >
                          <FiDownload size={12} /> Excel
                        </a>
                      )}
                      {!r.pdf_url && !r.excel_url && (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}