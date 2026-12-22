// ============================================================
// src/pages/budget/BudgetList.tsx
// ============================================================
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiTarget,
  FiPlus,
  FiRefreshCw,
  FiLoader,
  FiAlertCircle,
  FiInfo,
  FiInbox,
  FiCalendar,
  FiBriefcase,
  FiFileText,
  FiEye,
  FiDollarSign,
} from "react-icons/fi";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/AuthContext";
import { isMchungaji, getChurchFilterParams } from "../../lib/aut";
import { money } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Church = {
  id: string;
  name: string;
  code: string;
};

type BudgetItem = {
  department: string;
  department_name: string;
  amount: string | number;
};

type Budget = {
  id: string;
  church: string;
  year: number;
  status: string;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  items: BudgetItem[];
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
      console.warn(`[BudgetList] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// STATUS CONFIG
// ============================================================
const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  DRAFT: {
    label: "Rasimu",
    color: "bg-slate-50 text-slate-700 border-slate-200",
  },
  APPROVED: {
    label: "Imeidhinishwa",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  LOCKED: {
    label: "Imefungwa",
    color: "bg-brand-50 text-brand-700 border-brand-200",
  },
};

// ============================================================
// MAIN
// ============================================================
export default function BudgetList() {
  const { user, loading: authLoading } = useAuth();
  const mchungaji = isMchungaji(user);

  const [churches, setChurches] = useState<Church[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  // AUTO: Mchungaji → kanisa la kwanza la mtaa wake
  //       Wengine → user.church
  const [activeChurchId, setActiveChurchId] = useState<string>("");

  // ============================================================
  // LOAD
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");
    setWarnings([]);

    try {
      // 1. Churches — filtered kwa role
      const churchParams = getChurchFilterParams(user);
      const churchList = await safeGet<Church>("/churches/", {
        params: churchParams,
      });
      setChurches(churchList);

      // 2. AUTO-SELECT church
      let churchId = activeChurchId;
      if (churchList.length > 0) {
        if (mchungaji) {
          // Mchungaji: la kwanza kama halipo kwenye list
          const exists = churchList.find((c) => c.id === activeChurchId);
          if (!exists) {
            churchId = churchList[0].id;
            setActiveChurchId(churchId);
          }
        } else {
          // Wengine: kanisa lao pekee
          const own = churchList.find((c) => c.id === user?.church);
          churchId = own?.id ?? churchList[0].id;
          setActiveChurchId(churchId);
        }
      }

      // 3. Budgets kwa kanisa hilo
      const budgetList = churchId
        ? await safeGet<Budget>("/budgets/", { params: { church: churchId } })
        : [];
      setBudgets(budgetList);
    } catch (e) {
      console.error("[BudgetList] load error:", e);
      setErr("Imeshindwa kupakia bajeti.");
      setWarnings(["Baadhi ya data haikupatikana."]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (authLoading || !user) return;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id]);

  // ============================================================
  // COMPUTE
  // ============================================================
  const activeChurch = useMemo(
    () => churches.find((c) => c.id === activeChurchId) || churches[0],
    [churches, activeChurchId]
  );

  const years = useMemo(
    () =>
      Array.from(new Set(budgets.map((b) => String(b.year))))
        .sort()
        .reverse(),
    [budgets]
  );

  const totalBudget = useMemo(
    () =>
      budgets.reduce(
        (s, b) =>
          s + (b.items || []).reduce((si, it) => si + Number(it.amount), 0),
        0
      ),
    [budgets]
  );

  // ============================================================
  // LOADING
  // ============================================================
  if (authLoading || (loading && churches.length === 0)) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia bajeti...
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
            <FiTarget size={22} />
          </div>
          <div>
            <h1 className="page-title mb-0">Bajeti za Mwaka</h1>
            <p className="text-sm text-slate-500">
              {activeChurch?.name || "Kanisa"} · {budgets.length} bajeti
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
          <Link
            to="/budget/new"
            className="btn-primary inline-flex items-center gap-1.5"
          >
            <FiPlus size={16} /> Bajeti Mpya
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

      {/* SUMMARY */}
      {budgets.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-4">
            <div className="text-xs opacity-90 flex items-center gap-1">
              <FiDollarSign size={14} /> Jumla ya Bajeti
            </div>
            <div className="text-2xl font-bold mt-1">{money(totalBudget)}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <FiCalendar size={14} /> Miaka
            </div>
            <div className="text-2xl font-bold mt-1 text-slate-800">
              {years.length}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <FiFileText size={14} /> Bajeti
            </div>
            <div className="text-2xl font-bold mt-1 text-slate-800">
              {budgets.length}
            </div>
          </div>
        </div>
      )}

      {/* LIST */}
      {budgets.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
          <FiInbox size={40} className="mx-auto mb-2 text-slate-300" />
          <p className="text-sm">Hakuna bajeti bado.</p>
          <Link
            to="/budget/new"
            className="btn-primary mt-4 inline-flex items-center gap-1"
          >
            <FiPlus size={14} /> Unda Bajeti ya Kwanza
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {budgets
            .slice()
            .sort((a, b) => b.year - a.year)
            .map((b) => {
              const statusCfg = STATUS_CONFIG[b.status] ?? {
                label: b.status,
                color: "bg-slate-50 text-slate-700 border-slate-200",
              };
              const itemCount = (b.items || []).length;
              const yearTotal = (b.items || []).reduce(
                (s, it) => s + Number(it.amount),
                0
              );

              return (
                <div
                  key={b.id}
                  className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
                        <FiCalendar size={18} />
                      </div>
                      <div>
                        <div className="font-bold text-slate-800 text-lg">
                          Mwaka {b.year}
                        </div>
                        <div className="text-xs text-slate-500">
                          {activeChurch?.name || "Kanisa"}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${statusCfg.color}`}
                    >
                      {statusCfg.label}
                    </span>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500 flex items-center gap-1">
                        <FiBriefcase size={12} /> Idara
                      </span>
                      <span className="font-medium text-slate-800">
                        {itemCount}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 flex items-center gap-1">
                        <FiDollarSign size={12} /> Jumla
                      </span>
                      <span className="font-semibold text-slate-800">
                        {money(yearTotal)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex gap-2">
                    <Link
                      to={`/budget/tracking?year=${b.year}`}
                      className="btn inline-flex items-center gap-1 text-xs flex-1 justify-center"
                    >
                      <FiEye size={12} /> Fuatilia
                    </Link>
                    <Link
                      to={`/budget/split?year=${b.year}`}
                      className="btn inline-flex items-center gap-1 text-xs flex-1 justify-center"
                    >
                      <FiFileText size={12} /> Mgawanyo
                    </Link>
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}