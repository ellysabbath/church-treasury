// ============================================================
// src/pages/church/AccountDetail.tsx
// ============================================================
import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  FiBriefcase,
  FiArrowLeft,
  FiRefreshCw,
  FiLoader,
  FiAlertCircle,
  FiInfo,
  FiTrendingDown,
  FiCalendar,
  FiFileText,
} from "react-icons/fi";
import { api } from "../../lib/api";
import StatCard from "../../components/StatCard";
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
  date: string;
  amount: string | number;
  reason: string;
  voucher_no?: string;
};

type Transfer = {
  id: string;
  church: string;
  from_dept: string;
  to_dept: string;
  amount: string | number;
  date: string;
  reason: string;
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
      console.warn(`[AccountDetail] ${url} -> ${status} (ignored)`);
      return [];
    }
    throw error;
  }
}

async function safeGetOne<T>(url: string): Promise<T | null> {
  try {
    const { data } = await api.get(url);
    return (data as T) ?? null;
  } catch (error: unknown) {
    const status = (error as { response?: { status?: number } })?.response
      ?.status;
    if (status && [401, 403, 404].includes(status)) {
      console.warn(`[AccountDetail] ${url} -> ${status} (ignored)`);
      return null;
    }
    throw error;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function AccountDetail() {
  const { id } = useParams<{ id: string }>();

  const [department, setDepartment] = useState<Department | null>(null);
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

    if (!id) {
      setErr("Hakuna ID ya akaunti.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const [d, e, exp, t, c] = await Promise.allSettled([
      safeGetOne<Department>(`/departments/${id}/`),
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

    if (d.status === "fulfilled" && d.value) {
      setDepartment(d.value);
    } else {
      setDepartment(null);
      warns.push("Idara haikupatikana.");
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
  }, [id, activeChurchId]);

  // ============================================================
  // COMPUTE
  // ============================================================
  const computed = useMemo(() => {
    if (!department) {
      return { income: 0, spent: 0, closing: 0 };
    }

    let income = 0;
    for (const e of entries) {
      if (department.is_auto_sadaka) {
        income += toNumber(e.sadaka_total) * 0.5;
      }
      const din = e.dept_incomes?.find((x) => x.department === department.id);
      if (din) income += toNumber(din.amount);
    }

    const spent = expenses
      .filter((x) => x.department === department.id)
      .reduce((s, x) => s + toNumber(x.amount), 0);

    const transferIn = transfers
      .filter((x) => x.to_dept === department.id)
      .reduce((s, x) => s + toNumber(x.amount), 0);
    const transferOut = transfers
      .filter((x) => x.from_dept === department.id)
      .reduce((s, x) => s + toNumber(x.amount), 0);

    const netIncome = income + transferIn - transferOut;
    const closing = netIncome - spent;

    return { income: netIncome, spent, closing };
  }, [department, entries, expenses, transfers]);

  // Expenses za idara hii tu
  const expList = useMemo(
    () => expenses.filter((x) => x.department === id),
    [expenses, id]
  );

  // ============================================================
  // LOADING
  // ============================================================
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia akaunti...
      </div>
    );
  }

  // ============================================================
  // NOT FOUND
  // ============================================================
  if (!department) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
        <FiBriefcase size={32} className="mx-auto mb-2 text-slate-300" />
        <div className="font-semibold text-slate-700 mb-1">Akaunti haipo</div>
        <p className="text-sm mb-4">
          ID ya akaunti "{id}" haikupatikana.
        </p>
        <Link
          to="/church"
          className="btn-primary inline-flex items-center gap-1"
        >
          <FiArrowLeft size={14} /> Rudi kwenye Akaunti
        </Link>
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
          to="/church"
          className="inline-flex items-center gap-1 hover:text-brand-600"
        >
          <FiArrowLeft size={14} /> Akaunti 21
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-700 font-medium">{department.name}</span>
      </div>

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiBriefcase size={22} />
          </div>
          <div>
            <h1 className="page-title mb-0">{department.name}</h1>
            <p className="text-sm text-slate-500">
              {department.description} - {activeChurchName} - {m}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-lg px-2.5 py-1">
            <FiCalendar size={14} /> {m}
          </span>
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

      {/* STAT CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Mapato" value={money(computed.income)} tone="green" />
        <StatCard label="Matumizi" value={money(computed.spent)} tone="red" />
        <StatCard label="Salio" value={money(computed.closing)} />
        <StatCard label="Mwezi" value={m} />
      </div>

      {/* EXPENSES TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-brand-50">
          <div className="flex items-center gap-2">
            <FiFileText size={16} className="text-brand-700" />
            <h2 className="font-semibold text-brand-800 text-sm">
              Matumizi ya {department.name}
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            {expList.length} rekodi - {money(computed.spent)}
          </span>
        </div>

        {expList.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            <FiTrendingDown size={28} className="mx-auto mb-2 text-slate-300" />
            <p className="text-sm">Hakuna matumizi kwa mwezi huu.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left">
                <tr>
                  <th className="p-3 font-semibold text-slate-700 text-xs uppercase">
                    Tarehe
                  </th>
                  <th className="p-3 font-semibold text-slate-700 text-xs uppercase">
                    Sababu
                  </th>
                  <th className="p-3 font-semibold text-slate-700 text-xs uppercase">
                    Vocha
                  </th>
                  <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">
                    Kiasi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expList.map((x) => (
                  <tr key={x.id} className="hover:bg-brand-50/50">
                    <td className="p-3 text-slate-600 whitespace-nowrap">
                      {x.date}
                    </td>
                    <td className="p-3 text-slate-700">
                      {x.reason || "Hakuna"}
                    </td>
                    <td className="p-3 text-slate-500 font-mono text-xs">
                      {x.voucher_no || "Hakuna"}
                    </td>
                    <td className="p-3 text-right font-semibold text-red-700">
                      {money(toNumber(x.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* INFO - kama ni auto sadaka */}
      {department.is_auto_sadaka && (
        <div className="flex items-start gap-2 bg-emerald-50 text-emerald-800 text-sm px-3 py-2 rounded-lg border border-emerald-200">
          <FiInfo size={16} className="mt-0.5 shrink-0" />
          <div>
            <div className="font-semibold">Akaunti ya Auto Sadaka</div>
            <p className="text-xs mt-1">
              Mapato ya akaunti hii yanahesabiwa kiotomatiki: 50% ya Sadaka
              ya kila Sabato. Haihitaji kuingizwa kwa mkono.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}