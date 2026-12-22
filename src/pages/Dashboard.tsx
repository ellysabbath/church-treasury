import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiHome, FiTrendingUp, FiTrendingDown,
  FiGift, FiPlusCircle, FiFileText, FiBarChart2,
  FiArrowUp, FiArrowDown, FiMinus, FiCalendar,
  FiRefreshCw, FiLoader, FiInfo,
} from "react-icons/fi";
import { FaCampground } from "react-icons/fa6";
import { api } from "../lib/api";
import StatCard from "../components/StatCard";
import { SEC_BREAKDOWN, sadakaSplit, currentMonth } from "../lib/compute";
import { money } from "../lib/format";
import { FaCashRegister } from "react-icons/fa";

// ============================================================
// TYPES
// ============================================================
type Church = {
  id: string;
  name: string;
  code: string;
  address: string;
  mtaa: string;
  mtaa_name: string;
  status: "ACTIVE" | "INACTIVE";
};

type Entry = {
  id: string;
  church: string;
  date?: string;
  sabbath_number?: number;
  month: string;
  tithe: string | number;
  sadaka_total: string | number;
  camps_sec: string | number;
  camps_local: string | number;
  special_offerings?: { id: string; name: string; amount: string | number }[];
  dept_incomes?: { department: string; amount: string | number }[];
};

type Expense = {
  id: string;
  church: string;
  month: string;
  amount: string | number;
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
      console.warn(`[Dashboard] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function Dashboard() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [allEntries, setAllEntries] = useState<Entry[]>([]);
  const [allExpenses, setAllExpenses] = useState<Expense[]>([]);
  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);

  const month = currentMonth();
  const prevMonth = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 7);
  }, []);

  // ============================================================
  // LOAD
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setWarnings([]);

    const [c, e, exp] = await Promise.allSettled([
      safeGet<Church>("/churches/"),
      safeGet<Entry>("/entries/"),
      safeGet<Expense>("/expenses/"),
    ]);

    const warns: string[] = [];

    if (c.status === "fulfilled") {
      setChurches(c.value);
      // Kama activeChurchId haipo kwenye list, chagua ya kwanza
      if (c.value.length > 0 && !c.value.find((x) => x.id === activeChurchId)) {
        const first = c.value[0].id;
        setActiveChurchId(first);
        localStorage.setItem("lcts:activeChurchId", first);
      }
    } else {
      setChurches([]);
      warns.push("Makanisa hayakupatikana.");
    }

    if (e.status === "fulfilled") setAllEntries(e.value);
    else { setAllEntries([]); warns.push("Maingizo hayakupatikana."); }

    if (exp.status === "fulfilled") setAllExpenses(exp.value);
    else { setAllExpenses([]); warns.push("Matumizi hayakupatikana."); }

    if (warns.length) setWarnings(warns);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================================================
  // COMPUTE
  // ============================================================
  const activeChurch = useMemo(
    () => churches.find((x) => x.id === activeChurchId) || churches[0],
    [churches, activeChurchId]
  );

  const entries = useMemo(
    () => (activeChurch ? allEntries.filter((e) => e.church === activeChurch.id) : []),
    [allEntries, activeChurch]
  );
  const expenses = useMemo(
    () => (activeChurch ? allExpenses.filter((e) => e.church === activeChurch.id) : []),
    [allExpenses, activeChurch]
  );

  const me = useMemo(
    () =>
      entries
        .filter((e) => e.month === month)
        .map((e) => ({
          id: e.id,
          churchId: e.church,
          date: e.date || "",
          sabbathNumber: (e.sabbath_number || 1) as 1 | 2 | 3 | 4 | 5,
          month: e.month,
          tithe: Number(e.tithe),
          sadakaTotal: Number(e.sadaka_total),
          campsSEC: Number(e.camps_sec),
          campsLocal: Number(e.camps_local),
          specialOfferings: (e.special_offerings || []).map((s) => ({
            name: s.name,
            amount: Number(s.amount),
          })),
          departmentIncomes: (e.dept_incomes || []).reduce(
            (acc: Record<string, number>, d) => {
              acc[d.department] = Number(d.amount);
              return acc;
            },
            {}
          ),
          receiptNo: "",
          enteredBy: "",
          closed: false,
        })),
    [entries, month]
  );

  const prev = useMemo(
    () =>
      entries
        .filter((e) => e.month === prevMonth)
        .map((e) => ({
          id: e.id,
          churchId: e.church,
          date: e.date || "",
          sabbathNumber: (e.sabbath_number || 1) as 1 | 2 | 3 | 4 | 5,
          month: e.month,
          tithe: Number(e.tithe),
          sadakaTotal: Number(e.sadaka_total),
          campsSEC: Number(e.camps_sec),
          campsLocal: Number(e.camps_local),
          specialOfferings: (e.special_offerings || []).map((s) => ({
            name: s.name,
            amount: Number(s.amount),
          })),
          departmentIncomes: (e.dept_incomes || []).reduce(
            (acc: Record<string, number>, d) => {
              acc[d.department] = Number(d.amount);
              return acc;
            },
            {}
          ),
          receiptNo: "",
          enteredBy: "",
          closed: false,
        })),
    [entries, prevMonth]
  );

  const b = useMemo(() => SEC_BREAKDOWN(me), [me]);
  const bPrev = useMemo(() => SEC_BREAKDOWN(prev), [prev]);

  const sadakaChurch = useMemo(
    () => me.reduce((s, e) => s + sadakaSplit(e.sadakaTotal).local, 0),
    [me]
  );

  const totalExpenses = useMemo(
    () =>
      expenses
        .filter((x) => x.month === month)
        .reduce((s, x) => s + Number(x.amount), 0),
    [expenses, month]
  );

  const diff = b.total - bPrev.total;
  const pct = bPrev.total > 0 ? (diff / bPrev.total) * 100 : 0;

  // ============================================================
  // LOADING / NO CHURCH
  // ============================================================
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia...
      </div>
    );
  }

  if (!activeChurch) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
        <FiHome size={32} className="mx-auto mb-2 text-slate-300" />
        <div className="font-semibold text-slate-700 mb-1">Hakuna kanisa bado</div>
        <p className="text-sm mb-4">Ongeza kanisa la kwanza kuanza.</p>
        <Link to="/churches" className="btn-primary inline-flex items-center gap-1.5">
          <FiPlusCircle size={16} /> Ongeza Kanisa
        </Link>
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiHome size={22} />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-800">
              {activeChurch.name}
            </h1>
            <p className="text-sm text-slate-500">
              {activeChurch.code}
              {activeChurch.address && ` · ${activeChurch.address}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
            <FiCalendar size={14} /> {month}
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
              {warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* QUICK ACTIONS */}
      <div className="flex flex-wrap gap-2">
        <Link to="/entries/new" className="btn-primary inline-flex items-center gap-1.5">
          <FiPlusCircle size={15} /> Ingizo Jipya
        </Link>
        <Link to="/church/expenses/new" className="btn inline-flex items-center gap-1.5">
          <FiTrendingDown size={15} /> Matumizi Mapya
        </Link>
        <Link to="/statement" className="btn inline-flex items-center gap-1.5">
          <FiFileText size={15} /> Financial Statement
        </Link>
        <Link to="/reports/sec" className="btn inline-flex items-center gap-1.5">
          <FiBarChart2 size={15} /> SEC Monthly
        </Link>
      </div>

      {/* SEC BREAKDOWN CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Zaka (SEC)" value={money(b.tithe)} tone="blue" />
        <StatCard label="Sadaka 50% (SEC)" value={money(b.sadakaSEC)} tone="blue" />
        <StatCard label="Makambi (SEC)" value={money(b.camps)} tone="blue" />
        <StatCard label="Sadaka Maalum" value={money(b.specials)} tone="blue" />
      </div>

      {/* GRAND TOTAL + COMPARISON */}
      <div className="grid gap-3 md:grid-cols-3">
        <div className="md:col-span-2 bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-5">
          <div className="text-sm opacity-90">Jumla Kuu ya Amana (SEC)</div>
          <div className="text-3xl font-bold mt-1">{money(b.total)}</div>
          <div className="text-xs opacity-80 mt-1">
            Sabato {me.length} zimeingizwa mwezi huu · {month}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col justify-between">
          <div>
            <div className="text-xs text-slate-500">Mwezi uliopita</div>
            <div className="text-sm font-semibold text-slate-800 mt-1">{prevMonth}</div>
            <div className="text-lg font-bold text-slate-800 mt-1">{money(bPrev.total)}</div>
          </div>
          <div
            className={`mt-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg px-2.5 py-1 w-fit ${
              diff > 0
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : diff < 0
                ? "bg-red-50 text-red-700 border border-red-200"
                : "bg-slate-50 text-slate-600 border border-slate-200"
            }`}
          >
            {diff > 0 ? <FiArrowUp size={14} /> : diff < 0 ? <FiArrowDown size={14} /> : <FiMinus size={14} />}
            {diff === 0 ? "Hakuna mabadiliko" : `${Math.abs(pct).toFixed(1)}%`}
          </div>
        </div>
      </div>

      {/* INCOME / EXPENSE / COUNT */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <FiTrendingUp size={14} /> Sadaka → Kanisa
          </div>
          <div className="text-xl font-bold mt-1 text-emerald-800">{money(sadakaChurch)}</div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-red-700">
            <FiTrendingDown size={14} /> Matumizi ya Mwezi
          </div>
          <div className="text-xl font-bold mt-1 text-red-800">{money(totalExpenses)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <FaCashRegister size={14} /> Sabato Zilizoingizwa
          </div>
          <div className="text-xl font-bold mt-1 text-slate-800">{me.length}</div>
        </div>
      </div>

      {/* BREAKDOWN BARS */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
        <h2 className="font-semibold text-slate-800 text-sm">Mgawanyo wa Amana</h2>
        <BreakdownBar label="Zaka" value={b.tithe} total={b.total} color="bg-brand-600" icon={<FaCashRegister size={12} />} />
        <BreakdownBar label="Sadaka 50%" value={b.sadakaSEC} total={b.total} color="bg-brand-400" icon={<FiTrendingUp size={12} />} />
        <BreakdownBar label="Makambi" value={b.camps} total={b.total} color="bg-emerald-500" icon={<FaCampground size={12} />} />
        <BreakdownBar label="Sadaka Maalum" value={b.specials} total={b.total} color="bg-amber-500" icon={<FiGift size={12} />} />
      </div>
    </div>
  );
}

// ============================================================
// BREAKDOWN BAR
// ============================================================
function BreakdownBar({
  label, value, total, color, icon,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
  icon?: React.ReactNode;
}) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-600 mb-1">
        <span className="font-medium inline-flex items-center gap-1">
          {icon}
          {label}
        </span>
        <span>
          {money(value)}{" "}
          <span className="text-slate-400">({pct.toFixed(1)}%)</span>
        </span>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
        <div
          className={`h-2 ${color} rounded-full transition-all`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}