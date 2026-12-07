import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiFileText, FiCalendar, FiPrinter, FiTrendingUp, FiTrendingDown,
  FiBriefcase, FiPieChart, FiArrowRight, FiRefreshCw, FiLoader,
  FiAlertCircle, FiInfo,
} from "react-icons/fi";
import { api } from "../lib/api";
import { money, currentMonth } from "../lib/format";

// ============================================================
// TYPES
// ============================================================
type Church = {
  id: string;
  name: string;
  code: string;
  address: string;
  mtaa: string;
};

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
  date?: string;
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
  date: string;
  department: string;
  amount: string | number;
  reason: string;
  voucher_no?: string;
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
      console.warn(`[FinancialStatement] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function FinancialStatement() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );
  const [m, setM] = useState(currentMonth());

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

    const [c, d, e, exp] = await Promise.allSettled([
      safeGet<Church>("/churches/"),
      safeGet<Department>("/departments/"),
      safeGet<Entry>("/entries/", { params }),
      safeGet<Expense>("/expenses/", { params }),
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

  const me = useMemo(
    () => entries.filter((e) => e.month === m),
    [entries, m]
  );

  const mExpenses = useMemo(
    () => expenses.filter((x) => x.month === m),
    [expenses, m]
  );

  // SEC breakdown
  const b = useMemo(() => {
    let tithe = 0;
    let sadakaSEC = 0;
    let camps = 0;
    let specials = 0;

    for (const e of me) {
      tithe += Number(e.tithe);
      sadakaSEC += Number(e.sadaka_total) * 0.5;
      camps += Number(e.camps_sec);
      specials += (e.special_offerings || []).reduce(
        (s, x) => s + Number(x.amount),
        0
      );
    }
    return { tithe, sadakaSEC, camps, specials, total: tithe + sadakaSEC + camps + specials };
  }, [me]);

  // Sadaka → Kanisa (50%)
  const sadakaChurch = useMemo(
    () => me.reduce((s, e) => s + Number(e.sadaka_total) * 0.5, 0),
    [me]
  );

  // Makambi ya Kanisa (camps_local)
  const campsLocal = useMemo(
    () => me.reduce((s, e) => s + Number(e.camps_local), 0),
    [me]
  );

  const totalExpenses = useMemo(
    () => mExpenses.reduce((s, x) => s + Number(x.amount), 0),
    [mExpenses]
  );

  const totalIncome = b.tithe + sadakaChurch + b.camps + b.specials + campsLocal;
  const netBalance = totalIncome - totalExpenses;

  // Department rows
  const deptRows = useMemo(() => {
    return departments.map((d) => {
      // Mapato kutoka entries
      let income = 0;
      for (const e of me) {
        if (d.is_auto_sadaka) {
          income += Number(e.sadaka_total) * 0.5;
        }
        const din = e.dept_incomes?.find((x) => x.department === d.id);
        if (din) income += Number(din.amount);
      }

      // Matumizi
      const spent = mExpenses
        .filter((x) => x.department === d.id)
        .reduce((s, x) => s + Number(x.amount), 0);

      return {
        account: d,
        balance: {
          opening: 0,
          income,
          spent,
          closing: income - spent,
        },
      };
    });
  }, [departments, me, mExpenses]);

  const grandOpening = deptRows.reduce((s, r) => s + r.balance.opening, 0);
  const grandIncome = deptRows.reduce((s, r) => s + r.balance.income, 0);
  const grandSpent = deptRows.reduce((s, r) => s + r.balance.spent, 0);
  const grandClosing = deptRows.reduce((s, r) => s + r.balance.closing, 0);

  // Dept name lookup
  const getDeptName = (id: string) =>
    departments.find((d) => d.id === id)?.name || id;

  // ============================================================
  // LOADING
  // ============================================================
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia statement...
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
          <FiFileText className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">Financial Statement</h1>
            <p className="text-xs text-slate-500">
              {activeChurch?.name || "Kanisa"}
              {activeChurch?.address && ` · ${activeChurch.address}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2 py-1">
            <FiCalendar className="text-slate-400" size={14} />
            <input
              type="month"
              className="bg-transparent outline-none text-sm text-slate-700"
              value={m}
              onChange={(e) => setM(e.target.value)}
            />
          </div>
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1 text-xs"
          >
            <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            className="btn inline-flex items-center gap-1"
            onClick={() => window.print()}
          >
            <FiPrinter size={14} /> Chapisha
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <SummaryCard
          icon={<FiTrendingUp size={18} />}
          label="Mapato Yote"
          value={money(totalIncome)}
          tone="green"
        />
        <SummaryCard
          icon={<FiTrendingDown size={18} />}
          label="Matumizi Yote"
          value={money(totalExpenses)}
          tone="red"
        />
        <SummaryCard
          icon={<FiPieChart size={18} />}
          label="Salio"
          value={money(netBalance)}
          tone={netBalance >= 0 ? "brand" : "red"}
        />
      </div>

      {/* MAPATO */}
      <Section title="Mapato Yote" icon={<FiTrendingUp size={16} />}>
        <Row label="Zaka (SEC)" value={money(b.tithe)} />
        <Row label="Sadaka — Sehemu ya Kanisa (50%)" value={money(sadakaChurch)} />
        <Row label="Makambi (SEC)" value={money(b.camps)} />
        <Row label="Makambi (Kanisa)" value={money(campsLocal)} />
        <Row label="Sadaka Maalum" value={money(b.specials)} />
        <Row label="JUMLA YA MAPATO" value={money(totalIncome)} bold />
      </Section>

      {/* MATUMIZI */}
      <Section title="Matumizi Yote" icon={<FiTrendingDown size={16} />}>
        {mExpenses.length === 0 ? (
          <div className="px-4 py-3 text-sm text-slate-400">
            Hakuna matumizi mwezi huu.
          </div>
        ) : (
          mExpenses.map((x) => (
            <Row
              key={x.id}
              label={`${getDeptName(x.department)} — ${x.reason || "matumizi"}`}
              value={money(x.amount)}
            />
          ))
        )}
        <Row label="JUMLA YA MATUMIZI" value={money(totalExpenses)} bold />
      </Section>

      {/* MUHTASARI WA KILA IDARA */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-brand-50">
          <FiBriefcase size={16} className="text-brand-700" />
          <h2 className="font-semibold text-brand-800 text-sm">
            Muhtasari wa Kila Idara
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase">Idara</th>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">Salio Lililopita</th>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">Mapato</th>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">Matumizi</th>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">Salio la Mwisho</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deptRows.map(({ account, balance }) => (
                <tr key={account.id} className="hover:bg-brand-50/40">
                  <td className="p-3">
                    <Link
                      to={`/church/${account.id}`}
                      className="inline-flex items-center gap-1 text-slate-700 hover:text-brand-700"
                    >
                      {account.name}
                      <FiArrowRight size={12} />
                    </Link>
                  </td>
                  <td className="p-3 text-right text-slate-500">
                    {money(balance.opening)}
                  </td>
                  <td className="p-3 text-right text-emerald-700 font-medium">
                    {money(balance.income)}
                  </td>
                  <td className="p-3 text-right text-red-700 font-medium">
                    {money(balance.spent)}
                  </td>
                  <td className="p-3 text-right font-semibold text-slate-800">
                    {money(balance.closing)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-brand-50">
              <tr>
                <td className="p-3 font-bold text-brand-900">JUMLA</td>
                <td className="p-3 text-right font-bold text-brand-900">
                  {money(grandOpening)}
                </td>
                <td className="p-3 text-right font-bold text-brand-900">
                  {money(grandIncome)}
                </td>
                <td className="p-3 text-right font-bold text-brand-900">
                  {money(grandSpent)}
                </td>
                <td className="p-3 text-right font-bold text-brand-900">
                  {money(grandClosing)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* SIGNATURES — print only */}
      <div className="hidden print:block mt-10">
        <div className="text-center text-xs mb-6">
          <div className="font-bold text-base">{activeChurch?.name || "Kanisa"}</div>
          <div>{activeChurch?.address || ""}</div>
          <div>Financial Statement · {m}</div>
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
function SummaryCard({
  icon, label, value, tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "brand" | "green" | "red";
}) {
  const toneMap = {
    brand: "bg-gradient-to-r from-brand-600 to-brand-500 text-white",
    green: "bg-emerald-50 border-emerald-200 text-emerald-800",
    red: "bg-red-50 border-red-200 text-red-800",
  };
  return (
    <div className={`rounded-xl shadow-sm p-4 ${toneMap[tone]} ${tone === "brand" ? "" : "border"}`}>
      <div className="flex items-center gap-1.5 text-xs font-medium opacity-80">
        {icon}
        {label}
      </div>
      <div className="text-xl font-bold mt-1">{value}</div>
    </div>
  );
}

function Section({
  title, icon, children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-brand-50">
        <span className="text-brand-700">{icon}</span>
        <h2 className="font-semibold text-brand-800 text-sm">{title}</h2>
      </div>
      <div className="divide-y divide-slate-100">{children}</div>
    </div>
  );
}

function Row({
  label, value, bold,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between px-4 py-2.5 text-sm ${
        bold ? "bg-brand-50 font-bold text-brand-900" : "hover:bg-brand-50/40"
      }`}
    >
      <span className={bold ? "" : "text-slate-600"}>{label}</span>
      <span className={bold ? "" : "font-medium text-slate-800"}>{value}</span>
    </div>
  );
}