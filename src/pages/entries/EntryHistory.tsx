
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiClock,
  FiCalendar,
  FiRefreshCw,
  FiLoader,
  FiAlertCircle,
  FiInfo,
  FiArrowLeft,
  FiInbox,
  FiEye,
  FiCheckCircle,
  FiXCircle,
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
  special_offerings?: {
    id: string;
    name: string;
    amount: string | number;
  }[];
  dept_incomes?: {
    department: string;
    amount: string | number;
  }[];
};

type ApiConfig = {
  params?: Record<string, string>;
};

// ============================================================
// NUMBER HELPERS
// ============================================================

function toNumber(
  value: string | number | null | undefined
): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string") {
    const normalized = value.replace(/,/g, "").trim();
    const parsed = Number(normalized);

    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

// ============================================================
// MONEY FORMATTER
// ============================================================

function formatMoney(value: string | number): string {
  return money(toNumber(value));
}

// ============================================================
// ERROR HANDLER
// ============================================================

function getErrorMessage(error: unknown): string {
  const err = error as {
    response?: {
      data?: {
        detail?: string;
        message?: string;
      };
    };
    message?: string;
  };

  return (
    err.response?.data?.detail ||
    err.response?.data?.message ||
    err.message ||
    "Imeshindwa kupakia historia ya maingizo."
  );
}

// ============================================================
// SAFE API FETCH
// ============================================================

async function safeGet<T>(
  url: string,
  config?: ApiConfig
): Promise<T[]> {
  try {
    const { data } = await api.get(url, config);

    if (Array.isArray(data)) {
      return data as T[];
    }

    if (data?.results && Array.isArray(data.results)) {
      return data.results as T[];
    }

    return [];
  } catch (error: unknown) {
    const err = error as {
      response?: {
        status?: number;
      };
    };

    const status = err.response?.status;

    if ([401, 403, 404].includes(status ?? 0)) {
      console.warn(
        `[EntryHistory] ${url} → ${status} (ignored)`
      );

      return [];
    }

    throw error;
  }
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function EntryHistory() {
  // ----------------------------------------------------------
  // STATE
  // ----------------------------------------------------------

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

  // ----------------------------------------------------------
  // LOAD DATA
  // ----------------------------------------------------------

  const load = async (silent = false): Promise<void> => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setErr("");
    setWarnings([]);

    const params: Record<string, string> = {};

    if (activeChurchId) {
      params.church = activeChurchId;
    }

    if (m) {
      params.month = m;
    }

    try {
      const [churchResult, entryResult] = await Promise.allSettled([
        safeGet<Church>("/churches/"),
        safeGet<Entry>("/entries/", { params }),
      ]);

      const newWarnings: string[] = [];

      // CHURCHES

      if (churchResult.status === "fulfilled") {
        const churchData = churchResult.value;

        setChurches(churchData);

        if (!activeChurchId && churchData.length > 0) {
          const firstChurchId = churchData[0].id;

          setActiveChurchId(firstChurchId);

          localStorage.setItem(
            "lcts:activeChurchId",
            firstChurchId
          );
        }
      } else {
        setChurches([]);
        newWarnings.push("Makanisa hayakupatikana.");
      }

      // ENTRIES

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

  // ----------------------------------------------------------
  // LOAD EFFECT
  // ----------------------------------------------------------

  useEffect(() => {
    void load();

    // Reload when church or month changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChurchId, m]);

  // ----------------------------------------------------------
  // ACTIVE CHURCH
  // ----------------------------------------------------------

  const activeChurch = useMemo(() => {
    return (
      churches.find(
        (church) => church.id === activeChurchId
      ) || churches[0]
    );
  }, [churches, activeChurchId]);

  // ----------------------------------------------------------
  // FILTER AND SORT ENTRIES
  // ----------------------------------------------------------

  const filtered = useMemo(() => {
    return [...entries]
      .filter((entry) => {
        return !m || entry.month === m;
      })
      .sort((a, b) => {
        return a.date < b.date ? 1 : -1;
      });
  }, [entries, m]);

  // ----------------------------------------------------------
  // FINANCIAL TOTALS
  // ----------------------------------------------------------

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, entry) => {
        const tithe = toNumber(entry.tithe);
        const sadaka = toNumber(entry.sadaka_total);

        return {
          tithe: acc.tithe + tithe,
          sadaka: acc.sadaka + sadaka,
          count: acc.count + 1,
        };
      },
      {
        tithe: 0,
        sadaka: 0,
        count: 0,
      }
    );
  }, [filtered]);

  // ==========================================================
  // LOADING STATE
  // ==========================================================

  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader
          className="animate-spin mr-2"
          size={20}
        />
        Inapakia historia...
      </div>
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="space-y-4">

      {/* BREADCRUMB */}

      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link
          to="/entries"
          className="inline-flex items-center gap-1 hover:text-brand-600"
        >
          <FiArrowLeft size={14} />
          Maingizo
        </Link>

        <span className="text-slate-300">/</span>

        <span className="text-slate-700 font-medium">
          Historia
        </span>
      </div>

      {/* HEADER */}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiClock size={22} />
          </div>

          <div>
            <h1 className="page-title mb-0">
              Historia ya Maingizo
            </h1>

            <p className="text-sm text-slate-500">
              {activeChurch?.name || "Kanisa"} ·{" "}
              {filtered.length} rekodi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">

          {/* MONTH FILTER */}

          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1">
            <FiCalendar
              className="text-slate-400"
              size={14}
            />

            <input
              type="month"
              className="bg-transparent outline-none text-sm text-slate-700"
              value={m}
              onChange={(event) => setM(event.target.value)}
            />
          </div>

          {/* REFRESH */}

          <button
            type="button"
            onClick={() => void load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs"
          >
            <FiRefreshCw
              size={14}
              className={refreshing ? "animate-spin" : ""}
            />

            Refresh
          </button>
        </div>
      </div>

      {/* WARNINGS */}

      {warnings.length > 0 && (
        <div className="flex items-start gap-2 bg-amber-50 text-amber-800 text-sm px-3 py-2 rounded-lg border border-amber-200">
          <FiInfo
            size={16}
            className="mt-0.5 shrink-0"
          />

          <div>
            <div className="font-semibold">
              Baadhi ya data haikupatikana:
            </div>

            <ul className="list-disc list-inside mt-1 text-xs">
              {warnings.map((warning, index) => (
                <li key={index}>{warning}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* ERROR */}

      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle
            size={16}
            className="mt-0.5 shrink-0"
          />

          <span>{err}</span>
        </div>
      )}

      {/* SUMMARY CARDS */}

      {filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

          {/* RECORD COUNT */}

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">
              Rekodi
            </div>

            <div className="text-2xl font-bold text-slate-800 mt-1">
              {totals.count}
            </div>
          </div>

          {/* TITHE */}

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">
              Jumla ya Zaka
            </div>

            <div className="text-2xl font-bold text-brand-700 mt-1">
              {money(totals.tithe)}
            </div>
          </div>

          {/* SADAKA */}

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">
              Jumla ya Sadaka
            </div>

            <div className="text-2xl font-bold text-emerald-700 mt-1">
              {money(totals.sadaka)}
            </div>
          </div>

        </div>
      )}

      {/* TABLE */}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">

          <FiInbox
            size={40}
            className="mx-auto mb-2 text-slate-300"
          />

          <p className="text-sm">
            Hakuna maingizo yaliyorekodiwa.
          </p>

          <Link
            to="/entries/new"
            className="btn-primary mt-4 inline-flex items-center gap-1"
          >
            <FiPlusFallback />
            Ongeza Ingizo la Kwanza
          </Link>

        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">

          <table className="w-full text-sm">

            {/* TABLE HEADER */}

            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Tarehe
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">
                  Sabato
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                  Zaka
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                  Sadaka
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Risiti
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">
                  Hali
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase"></th>
              </tr>
            </thead>

            {/* TABLE BODY */}

            <tbody className="divide-y divide-slate-100">
              {filtered.map((entry) => (
                <tr
                  key={entry.id}
                  className="hover:bg-brand-50/50"
                >

                  {/* DATE */}

                  <td className="p-3 text-slate-700 whitespace-nowrap">
                    {dateFmt(entry.date)}
                  </td>

                  {/* SABBATH NUMBER */}

                  <td className="p-3 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-brand-100 text-brand-700 text-xs font-bold">
                      {entry.sabbath_number}
                    </span>
                  </td>

                  {/* TITHE */}

                  <td className="p-3 text-right font-medium text-slate-800">
                    {formatMoney(entry.tithe)}
                  </td>

                  {/* SADAKA */}

                  <td className="p-3 text-right font-medium text-slate-800">
                    {formatMoney(entry.sadaka_total)}
                  </td>

                  {/* RECEIPT */}

                  <td className="p-3 text-slate-500 font-mono text-xs">
                    {entry.receipt_no || "—"}
                  </td>

                  {/* STATUS */}

                  <td className="p-3 text-center">
                    {entry.closed ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200">
                        <FiCheckCircle size={11} />
                        Imefungwa
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-amber-50 text-amber-700 border-amber-200">
                        <FiXCircle size={11} />
                        Wazi
                      </span>
                    )}
                  </td>

                  {/* ACTION */}

                  <td className="p-3">
                    <Link
                      to={`/entries/${entry.id}`}
                      className="btn inline-flex items-center gap-1 text-xs"
                    >
                      <FiEye size={12} />
                      Fungua
                    </Link>
                  </td>

                </tr>
              ))}
            </tbody>

            {/* TABLE FOOTER */}

            <tfoot className="bg-brand-50">
              <tr>

                <td
                  colSpan={2}
                  className="p-3 font-bold text-brand-900"
                >
                  JUMLA
                </td>

                <td className="p-3 text-right font-bold text-brand-900">
                  {money(totals.tithe)}
                </td>

                <td className="p-3 text-right font-bold text-brand-900">
                  {money(totals.sadaka)}
                </td>

                <td colSpan={3}></td>

              </tr>
            </tfoot>

          </table>
        </div>
      )}

    </div>
  );
}

// ============================================================
// PLUS ICON
// ============================================================

function FiPlusFallback() {
  return (
    <span className="inline-flex items-center justify-center font-bold">
      +
    </span>
  );
}
