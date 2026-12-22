// ============================================================
// src/pages/Dashboard.tsx
// ============================================================
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiHome,
  FiTrendingUp,
  FiTrendingDown,
  FiGift,
  FiPlusCircle,
  FiFileText,
  FiBarChart2,
  FiArrowUp,
  FiArrowDown,
  FiMinus,
  FiCalendar,
  FiRefreshCw,
  FiLoader,
  FiInfo,
} from "react-icons/fi";
import { FaCampground } from "react-icons/fa6";
import { FaCashRegister } from "react-icons/fa";

import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import { isMchungaji, getChurchFilterParams } from "../lib/aut";

import StatCard from "../components/StatCard";
import { currentMonth } from "../lib/compute";
import { money } from "../lib/format";

// ============================================================
// TYPES
// ============================================================
type MoneyValue = string | number | null | undefined;

type Church = {
  id: string;
  name: string;
  code: string;
  address?: string;
  mtaa?: string;
  mtaa_name?: string;
  status?: "ACTIVE" | "INACTIVE";
};

type SpecialOffering = {
  id?: string;
  name: string;
  bucket: "SEC" | "LOCAL";
  amount: MoneyValue;
};

type DeptIncome = {
  department: string;
  department_name?: string;
  amount: MoneyValue;
};

type Entry = {
  id: string;
  church: string;
  date?: string;
  sabbath_number?: number;
  month: string;

  tithe: MoneyValue;
  sadaka_58_sec: MoneyValue;
  camps_sec: MoneyValue;

  sadaka_42_local: MoneyValue;
  majengo_local: MoneyValue;
  camps_local: MoneyValue;

  special_offerings?: SpecialOffering[];
  dept_incomes?: DeptIncome[];
};

type Expense = {
  id: string;
  church: string;
  month: string;
  amount: MoneyValue;
};

// ============================================================
// HELPERS
// ============================================================
function toNumber(value: MoneyValue): number {
  if (value === null || value === undefined || value === "") return 0;
  const parsed =
    typeof value === "number"
      ? value
      : Number(String(value).replace(/,/g, "").trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

function extractList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (
    typeof data === "object" &&
    data !== null &&
    "results" in data &&
    Array.isArray((data as any).results)
  ) {
    return (data as any).results as T[];
  }
  return [];
}

// ============================================================
// MAIN
// ============================================================
export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const mchungaji = isMchungaji(user);

  const [churches, setChurches] = useState<Church[]>([]);
  const [allEntries, setAllEntries] = useState<Entry[]>([]);
  const [allExpenses, setAllExpenses] = useState<Expense[]>([]);

  // Kwa Mchungaji: kanisa la kwanza la mtaa wake (auto)
  // Kwa wengine: kanisa lao pekee (auto)
  const [activeChurchId, setActiveChurchId] = useState<string>("");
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
  // LOAD (API)
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    setWarnings([]);

    try {
      // Filter churches kwa role:
      // - Mchungaji: mtaa wake (makanisa yote)
      // - Wengine: kanisa lao pekee
      const churchParams = getChurchFilterParams(user);

      const [cRes, eRes, expRes] = await Promise.allSettled([
        api.get("/churches/", { params: churchParams }),
        api.get("/entries/"),
        api.get("/expenses/"),
      ]);

      const warns: string[] = [];
      let loadedChurches: Church[] = [];

      // CHURCHES
      if (cRes.status === "fulfilled") {
        loadedChurches = extractList<Church>(cRes.value.data);
        setChurches(loadedChurches);

        // AUTO-SELECT:
        // - Mchungaji: chagua la kwanza kiotomatiki (au la kwanza kama activeChurchId haipo)
        // - Wengine: kanisa lao pekee
        if (loadedChurches.length > 0) {
          if (mchungaji) {
            const exists = loadedChurches.find((x) => x.id === activeChurchId);
            if (!exists) {
              setActiveChurchId(loadedChurches[0].id);
            }
          } else {
            // Wasio Mchungaji — lazima iwe user.church
            const own = loadedChurches.find((x) => x.id === user?.church);
            setActiveChurchId(own?.id ?? loadedChurches[0].id);
          }
        }
      } else {
        setChurches([]);
        warns.push("Makanisa hayakupatikana.");
      }

      // ENTRIES
      if (eRes.status === "fulfilled") {
        setAllEntries(extractList<Entry>(eRes.value.data));
      } else {
        setAllEntries([]);
        warns.push("Maingizo hayakupatikana.");
      }

      // EXPENSES
      if (expRes.status === "fulfilled") {
        setAllExpenses(extractList<Expense>(expRes.value.data));
      } else {
        setAllExpenses([]);
        warns.push("Matumizi hayakupatikana.");
      }

      setWarnings(warns);
    } catch (e) {
      console.error("[Dashboard] load error:", e);
      setWarnings(["Imeshindwa kupakia taarifa."]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) return;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id]);

  // ============================================================
  // ACTIVE CHURCH
  // ============================================================
  const activeChurch = useMemo(
    () => churches.find((x) => x.id === activeChurchId) || churches[0],
    [churches, activeChurchId]
  );

  // ============================================================
  // FILTER ENTRIES / EXPENSES
  // ============================================================
  const entries = useMemo(
    () =>
      activeChurch
        ? allEntries.filter((e) => e.church === activeChurch.id)
        : [],
    [allEntries, activeChurch]
  );

  const expenses = useMemo(
    () =>
      activeChurch
        ? allExpenses.filter((e) => e.church === activeChurch.id)
        : [],
    [allExpenses, activeChurch]
  );

  // ============================================================
  // A: SEC (AMANA) — mwezi huu
  // ============================================================
  const sec = useMemo(() => {
    const monthly = entries.filter((e) => e.month === month);

    let tithe = 0;
    let sadaka58 = 0;
    let camps = 0;
    let specials = 0;

    for (const e of monthly) {
      tithe += toNumber(e.tithe);
      sadaka58 += toNumber(e.sadaka_58_sec);
      camps += toNumber(e.camps_sec);

      specials += (e.special_offerings || [])
        .filter((s) => s.bucket === "SEC")
        .reduce((sum, x) => sum + toNumber(x.amount), 0);
    }

    return {
      tithe,
      sadaka58,
      camps,
      specials,
      total: tithe + sadaka58 + camps + specials,
      sabbaths: monthly.length,
    };
  }, [entries, month]);

  // ============================================================
  // A: SEC — mwezi uliopita
  // ============================================================
  const secPrev = useMemo(() => {
    const monthly = entries.filter((e) => e.month === prevMonth);

    let tithe = 0;
    let sadaka58 = 0;
    let camps = 0;
    let specials = 0;

    for (const e of monthly) {
      tithe += toNumber(e.tithe);
      sadaka58 += toNumber(e.sadaka_58_sec);
      camps += toNumber(e.camps_sec);

      specials += (e.special_offerings || [])
        .filter((s) => s.bucket === "SEC")
        .reduce((sum, x) => sum + toNumber(x.amount), 0);
    }

    return {
      tithe,
      sadaka58,
      camps,
      specials,
      total: tithe + sadaka58 + camps + specials,
    };
  }, [entries, prevMonth]);

  // ============================================================
  // B: KANISA (LOCAL) — mwezi huu
  // ============================================================
  const kanisa = useMemo(() => {
    const monthly = entries.filter((e) => e.month === month);

    let sadaka42 = 0;
    let majengo = 0;
    let camps = 0;
    let specials = 0;
    let depts = 0;

    for (const e of monthly) {
      sadaka42 += toNumber(e.sadaka_42_local);
      majengo += toNumber(e.majengo_local);
      camps += toNumber(e.camps_local);

      specials += (e.special_offerings || [])
        .filter((s) => s.bucket === "LOCAL")
        .reduce((sum, x) => sum + toNumber(x.amount), 0);

      depts += (e.dept_incomes || []).reduce(
        (sum, d) => sum + toNumber(d.amount),
        0
      );
    }

    return {
      sadaka42,
      majengo,
      camps,
      specials,
      depts,
      total: sadaka42 + majengo + camps + specials + depts,
    };
  }, [entries, month]);

  // ============================================================
  // EXPENSES — mwezi huu
  // ============================================================
  const totalExpenses = useMemo(
    () =>
      expenses
        .filter((x) => x.month === month)
        .reduce((s, x) => s + toNumber(x.amount), 0),
    [expenses, month]
  );

  // ============================================================
  // COMPARISON
  // ============================================================
  const diff = sec.total - secPrev.total;
  const pct = secPrev.total > 0 ? (diff / secPrev.total) * 100 : 0;

  // ============================================================
  // LOADING / NO CHURCH
  // ============================================================
  if (authLoading || loading) {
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
        <div className="font-semibold text-slate-700 mb-1">
          Hakuna kanisa bado
        </div>
        <p className="text-sm mb-4">
          {mchungaji
            ? "Hakuna makanisa kwenye mtaa wako bado."
            : "Kanisa lako halijaunganishwa. Wasiliana na msimamizi."}
        </p>
        {mchungaji && (
          <Link
            to="/churches"
            className="btn-primary inline-flex items-center gap-1.5"
          >
            <FiPlusCircle size={16} /> Ongeza Kanisa
          </Link>
        )}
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
        <Link
          to="/entries/new"
          className="btn-primary inline-flex items-center gap-1.5"
        >
          <FiPlusCircle size={15} /> Ingizo Jipya
        </Link>
        <Link
          to="/church/expenses/new"
          className="btn inline-flex items-center gap-1.5"
        >
          <FiTrendingDown size={15} /> Matumizi Mapya
        </Link>
        <Link to="/statement" className="btn inline-flex items-center gap-1.5">
          <FiFileText size={15} /> Financial Statement
        </Link>
        <Link to="/reports/sec" className="btn inline-flex items-center gap-1.5">
          <FiBarChart2 size={15} /> SEC Monthly
        </Link>
      </div>

      {/* A: SEC BREAKDOWN CARDS */}
      <div>
        <h2 className="text-xs font-bold text-brand-800 uppercase mb-2">
          A: Pesa ya Amana (Jimbo)
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label="Zaka (SEC)" value={money(sec.tithe)} tone="blue" />
          <StatCard
            label="58% Sadaka (SEC)"
            value={money(sec.sadaka58)}
            tone="blue"
          />
          <StatCard
            label="Makambi (SEC)"
            value={money(sec.camps)}
            tone="blue"
          />
          <StatCard
            label="Sadaka Nyinginezo"
            value={money(sec.specials)}
            tone="blue"
          />
        </div>
      </div>

      {/* B: KANISA BREAKDOWN CARDS */}
      <div>
        <h2 className="text-xs font-bold text-emerald-800 uppercase mb-2">
          B: Pesa ya Kanisa (Local)
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            label="42% Sadaka (Kanisa)"
            value={money(kanisa.sadaka42)}
            tone="green"
          />
          <StatCard
            label="Majengo"
            value={money(kanisa.majengo)}
            tone="green"
          />
          <StatCard
            label="Makambi (Local)"
            value={money(kanisa.camps)}
            tone="green"
          />
          <StatCard
            label="Sadaka Maalum"
            value={money(kanisa.specials)}
            tone="green"
          />
        </div>
      </div>

      {/* GRAND TOTAL + COMPARISON */}
      <div className="grid gap-3 md:grid-cols-3">
        <div className="md:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="text-sm text-slate-500">C: Jumla Kuu (A + B)</div>
          <div className="text-3xl font-bold mt-1 text-slate-800">
            {money(sec.total + kanisa.total)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Sabato {sec.sabbaths} zimeingizwa mwezi huu · {month}
          </div>

          <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
            <div className="bg-slate-50 rounded-lg p-2 border border-slate-200">
              <div className="text-slate-500">A: Amana (SEC)</div>
              <div className="font-bold text-base text-slate-800">
                {money(sec.total)}
              </div>
            </div>
            <div className="bg-slate-50 rounded-lg p-2 border border-slate-200">
              <div className="text-slate-500">B: Kanisa (Local)</div>
              <div className="font-bold text-base text-slate-800">
                {money(kanisa.total)}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col justify-between">
          <div>
            <div className="text-xs text-slate-500">Mwezi uliopita (Amana)</div>
            <div className="text-sm font-semibold text-slate-800 mt-1">
              {prevMonth}
            </div>
            <div className="text-lg font-bold text-slate-800 mt-1">
              {money(secPrev.total)}
            </div>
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
            {diff > 0 ? (
              <FiArrowUp size={14} />
            ) : diff < 0 ? (
              <FiArrowDown size={14} />
            ) : (
              <FiMinus size={14} />
            )}
            {diff === 0 ? "Hakuna mabadiliko" : `${Math.abs(pct).toFixed(1)}%`}
          </div>
        </div>
      </div>

      {/* INCOME / EXPENSE / COUNT */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <FiTrendingUp size={14} /> Sadaka → Kanisa
          </div>
          <div className="text-xl font-bold mt-1 text-slate-800">
            {money(kanisa.sadaka42)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-red-700">
            <FiTrendingDown size={14} /> Matumizi ya Mwezi
          </div>
          <div className="text-xl font-bold mt-1 text-slate-800">
            {money(totalExpenses)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <FaCashRegister size={14} /> Sabato Zilizoingizwa
          </div>
          <div className="text-xl font-bold mt-1 text-slate-800">
            {sec.sabbaths}
          </div>
        </div>
      </div>

      {/* BREAKDOWN BARS — A */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
        <h2 className="font-semibold text-slate-800 text-sm">
          Mgawanyo wa Amana (A)
        </h2>
        <BreakdownBar
          label="Zaka"
          value={sec.tithe}
          total={sec.total}
          color="bg-brand-600"
          icon={<FaCashRegister size={12} />}
        />
        <BreakdownBar
          label="58% Sadaka"
          value={sec.sadaka58}
          total={sec.total}
          color="bg-brand-400"
          icon={<FiTrendingUp size={12} />}
        />
        <BreakdownBar
          label="Makambi (SEC)"
          value={sec.camps}
          total={sec.total}
          color="bg-emerald-500"
          icon={<FaCampground size={12} />}
        />
        <BreakdownBar
          label="Sadaka Nyinginezo"
          value={sec.specials}
          total={sec.total}
          color="bg-amber-500"
          icon={<FiGift size={12} />}
        />
      </div>

      {/* BREAKDOWN BARS — B */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
        <h2 className="font-semibold text-slate-800 text-sm">
          Mgawanyo wa Kanisa (B)
        </h2>
        <BreakdownBar
          label="42% Sadaka"
          value={kanisa.sadaka42}
          total={kanisa.total}
          color="bg-emerald-600"
          icon={<FiTrendingUp size={12} />}
        />
        <BreakdownBar
          label="Majengo"
          value={kanisa.majengo}
          total={kanisa.total}
          color="bg-emerald-400"
          icon={<FiFileText size={12} />}
        />
        <BreakdownBar
          label="Makambi (Local)"
          value={kanisa.camps}
          total={kanisa.total}
          color="bg-teal-500"
          icon={<FaCampground size={12} />}
        />
        <BreakdownBar
          label="Sadaka Maalum"
          value={kanisa.specials}
          total={kanisa.total}
          color="bg-amber-500"
          icon={<FiGift size={12} />}
        />
        <BreakdownBar
          label="Mapato ya Idara"
          value={kanisa.depts}
          total={kanisa.total}
          color="bg-slate-500"
          icon={<FiBarChart2 size={12} />}
        />
      </div>
    </div>
  );
}

// ============================================================
// BREAKDOWN BAR
// ============================================================
function BreakdownBar({
  label,
  value,
  total,
  color,
  icon,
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