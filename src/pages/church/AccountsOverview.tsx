// ============================================================
// src/pages/church/AccountsOverview.tsx
// Akaunti 21 za Kanisa - muhtasari wa mapato, matumizi na salio
// ============================================================
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiBriefcase,
  FiRefreshCw,
  FiLoader,
  FiAlertCircle,
  FiInfo,
  FiChevronRight,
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
  sort_order: number;
};

type Entry = {
  id: string;
  church: string;
  month: string;
  sadaka_total: string | number;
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

type Expense = {
  id: string;
  church: string;
  month: string;
  department: string;
  amount: string | number;
};

type Transfer = {
  id: string;
  church: string;
  from_dept: string;
  to_dept: string;
  amount: string | number;
  date: string;
};

type Church = {
  id: string;
  name: string;
  code?: string;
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

async function safeGet<T>(
  url: string,
  config?: { params?: Record<string, unknown> }
): Promise<T[]> {
  try {
    const { data } = await api.get(url, config);
    if (Array.isArray(data)) return data as T[];
    if (
      typeof data === "object" &&
      data !== null &&
      "results" in data &&
      Array.isArray((data as { results?: unknown }).results)
    ) {
      return (data as { results: T[] }).results;
    }
    return [];
  } catch (error: unknown) {
    const status = (error as { response?: { status?: number } })?.response
      ?.status;
    if (status && [401, 403, 404].includes(status)) {
      console.warn(`[AccountsOverview] ${url} -> ${status} (ignored)`);
      return [];
    }
    throw error;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function AccountsOverview() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const activeChurchId = localStorage.getItem("lcts:activeChurchId") || "";
  const [activeChurchName, setActiveChurchName] = useState<string>("Kanisa");

  const m = currentMonth();

  // ============================================================
  // LOAD
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");
    setWarnings([]);

    const [d, e, exp, t, c] = await Promise.allSettled([
      safeGet<Department>("/departments/"),
      safeGet<Entry>("/entries/", {
        params: { month: m, church: activeChurchId },
      }),
      safeGet<Expense>("/expenses/", {
        params: { month: m, church: activeChurchId },
      }),
      safeGet<Transfer>("/transfers/", {
        params: { church: activeChurchId },
      }),
      safeGet<Church>("/churches/"),
    ]);

    const warns: string[] = [];

    if (d.status === "fulfilled") setDepartments(d.value);
    else {
      setDepartments([]);
      warns.push("Idara hazikupatikana.");
    }

    if (e.status === "fulfilled") setEntries(e.value);
    else {
      setEntries([]);
      warns.push("Maingizo hayakupatikana.");
    }

    if (exp.status === "fulfilled") setExpenses(exp.value);
    else {
      setExpenses([]);
      warns.push("Matumizi hayakupatikana.");
    }

    if (t.status === "fulfilled") setTransfers(t.value);
    else {
      setTransfers([]);
      warns.push("Uhamishaji haukupatikana.");
    }

    if (c.status === "fulfilled" && activeChurchId) {
      const ch = c.value.find((x) => x.id === activeChurchId);
      if (ch) setActiveChurchName(ch.name);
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
  // COMPUTE - kwa kila idara
  // ============================================================
  const rows = useMemo(() => {
    return departments.map((d) => {
      // Mapato kutoka entries (dept_incomes + auto sadaka)
      let income = 0;
      for (const e of entries) {
        if (d.is_auto_sadaka) {
          income += toNumber(e.sadaka_total) * 0.5;
        }
        const din = e.dept_incomes?.find((x) => x.department === d.id);
        if (din) income += toNumber(din.amount);
      }

      // Matumizi kutoka expenses
      const spent = expenses
        .filter((x) => x.department === d.id)
        .reduce((s, x) => s + toNumber(x.amount), 0);

      // Uhamishaji (in/out)
      const transferIn = transfers
        .filter((x) => x.to_dept === d.id)
        .reduce((s, x) => s + toNumber(x.amount), 0);
      const transferOut = transfers
        .filter((x) => x.from_dept === d.id)
        .reduce((s, x) => s + toNumber(x.amount), 0);

      const netIncome = income + transferIn - transferOut;
      const closing = netIncome - spent;

      return {
        department: d,
        income: netIncome,
        spent,
        closing,
      };
    });
  }, [departments, entries, expenses, transfers]);

  // Jumla kuu
  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        income: acc.income + r.income,
        spent: acc.spent + r.spent,
        closing: acc.closing + r.closing,
      }),
      { income: 0, spent: 0, closing: 0 }
    );
  }, [rows]);

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiBriefcase size={22} />
          </div>
          <div>
            <h1 className="page-title mb-0">Akaunti 21 za Kanisa</h1>
            <p className="text-sm text-slate-500">
              {activeChurchName} - Mwezi: {m}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => load(true)}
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
          <FiInfo size={16} className="mt-0.5 shrink-0" />
          <div>
            <div className="font-semibold">
              Baadhi ya data haikupatikana:
            </div>
            <ul className="list-disc list-inside mt-1 text-xs">
              {warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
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

      {/* LOADING / TABLE */}
      {loading ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-400">
          <FiLoader className="animate-spin mx-auto mb-2" size={24} />
          Inapakia akaunti...
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  #
                </th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Akaunti
                </th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                  Mapato
                </th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                  Matumizi
                </th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                  Salio
                </th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase"></th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {rows.map((r, i) => (
                <tr key={r.department.id} className="hover:bg-brand-50/50">
                  <td className="p-3 text-slate-500">{i + 1}</td>
                  <td className="p-3">
                    <div className="font-medium text-slate-800">
                      {r.department.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {r.department.id}
                    </div>
                  </td>
                  <td className="p-3 text-right text-emerald-700 font-medium">
                    {money(r.income)}
                  </td>
                  <td className="p-3 text-right text-red-700 font-medium">
                    {money(r.spent)}
                  </td>
                  <td className="p-3 text-right font-semibold text-slate-800">
                    {money(r.closing)}
                  </td>
                  <td className="p-3">
                    <Link
                      className="btn inline-flex items-center gap-1 text-xs"
                      to={`/church/${r.department.id}`}
                    >
                      Fungua <FiChevronRight size={12} />
                    </Link>
                  </td>
                </tr>
              ))}

              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-slate-500">
                    Hakuna idara zilizopatikana. Bonyeza{" "}
                    <Link
                      to="/departments"
                      className="text-brand-700 font-semibold underline"
                    >
                      hapa
                    </Link>{" "}
                    kuongeza idara.
                  </td>
                </tr>
              )}
            </tbody>

            {rows.length > 0 && (
              <tfoot className="bg-brand-50">
                <tr>
                  <td colSpan={2} className="p-3 font-bold text-brand-900">
                    JUMLA
                  </td>
                  <td className="p-3 text-right font-bold text-brand-900">
                    {money(totals.income)}
                  </td>
                  <td className="p-3 text-right font-bold text-brand-900">
                    {money(totals.spent)}
                  </td>
                  <td className="p-3 text-right font-bold text-brand-900">
                    {money(totals.closing)}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </div>
  );
}