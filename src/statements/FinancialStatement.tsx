
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import {
  FiFileText,
  FiCalendar,
  FiPrinter,
  FiTrendingUp,
  FiTrendingDown,
  FiBriefcase,
  FiPieChart,
  FiArrowRight,
  FiRefreshCw,
  FiLoader,
  FiAlertCircle,
  FiInfo,
} from "react-icons/fi";

import { api } from "../lib/api";
import { money, currentMonth } from "../lib/format";

// ============================================================
// TYPES
// ============================================================

type MoneyValue = string | number | null | undefined;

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

type SpecialOffering = {
  id: string;
  name: string;
  amount: MoneyValue;
};

type DepartmentIncome = {
  department: string;
  amount: MoneyValue;
};

type Entry = {
  id: string;
  church: string;
  month: string;
  date?: string;
  tithe: MoneyValue;
  sadaka_total: MoneyValue;
  camps_sec: MoneyValue;
  camps_local: MoneyValue;
  special_offerings?: SpecialOffering[];
  dept_incomes?: DepartmentIncome[];
};

type Expense = {
  id: string;
  church: string;
  month: string;
  date: string;
  department: string;
  amount: MoneyValue;
  reason: string;
  voucher_no?: string;
};

type DepartmentBalance = {
  opening: number;
  income: number;
  spent: number;
  closing: number;
};

type DepartmentRow = {
  account: Department;
  balance: DepartmentBalance;
};

type FinancialSummary = {
  tithe: number;
  sadakaSEC: number;
  camps: number;
  specials: number;
  total: number;
};

// ============================================================
// HELPERS
// ============================================================

/**
 * Converts API monetary values into safe numbers.
 * Supports strings such as "1000", "1,000.50" and numbers.
 */
function toNumber(value: MoneyValue): number {
  if (value === null || value === undefined || value === "") {
    return 0;
  }

  const parsed =
    typeof value === "number"
      ? value
      : Number(String(value).replace(/,/g, "").trim());

  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Formats monetary values safely.
 */
function formatMoney(value: MoneyValue): string {
  return money(toNumber(value));
}

/**
 * Extracts an API error message.
 */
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
    err?.response?.data?.detail ||
    err?.response?.data?.message ||
    err?.message ||
    "Imeshindikana kupata taarifa. Tafadhali jaribu tena."
  );
}

// ============================================================
// SAFE FETCH
// ============================================================

async function safeGet<T>(
  url: string,
  config?: any
): Promise<T[]> {
  const response = await api.get(url, config);
  const data = response.data;

  if (Array.isArray(data)) {
    return data as T[];
  }

  if (data?.results && Array.isArray(data.results)) {
    return data.results as T[];
  }

  return [];
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function FinancialStatement() {
  // ----------------------------------------------------------
  // STATE
  // ----------------------------------------------------------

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

  // ----------------------------------------------------------
  // LOAD DATA
  // ----------------------------------------------------------

  const load = async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setErr("");
    setWarnings([]);

    try {
      const params: Record<string, string> = {
        month: m,
      };

      if (activeChurchId) {
        params.church = activeChurchId;
      }

      const results = await Promise.allSettled([
        safeGet<Church>("/churches/"),
        safeGet<Department>("/departments/"),
        safeGet<Entry>("/entries/", { params }),
        safeGet<Expense>("/expenses/", { params }),
      ]);

      const warns: string[] = [];

      // ------------------------------------------------------
      // CHURCHES
      // ------------------------------------------------------

      const churchResult = results[0];

      if (churchResult.status === "fulfilled") {
        const data = churchResult.value;

        setChurches(data);

        if (
          !activeChurchId &&
          data.length > 0
        ) {
          const firstChurchId = data[0].id;

          setActiveChurchId(firstChurchId);

          localStorage.setItem(
            "lcts:activeChurchId",
            firstChurchId
          );
        }
      } else {
        setChurches([]);
        warns.push("Makanisa hayakupatikana.");
      }

      // ------------------------------------------------------
      // DEPARTMENTS
      // ------------------------------------------------------

      const departmentResult = results[1];

      if (departmentResult.status === "fulfilled") {
        setDepartments(departmentResult.value);
      } else {
        setDepartments([]);
        warns.push("Idara hazikupatikana.");
      }

      // ------------------------------------------------------
      // ENTRIES
      // ------------------------------------------------------

      const entryResult = results[2];

      if (entryResult.status === "fulfilled") {
        setEntries(entryResult.value);
      } else {
        setEntries([]);
        warns.push("Maingizo hayakupatikana.");
      }

      // ------------------------------------------------------
      // EXPENSES
      // ------------------------------------------------------

      const expenseResult = results[3];

      if (expenseResult.status === "fulfilled") {
        setExpenses(expenseResult.value);
      } else {
        setExpenses([]);
        warns.push("Matumizi hayakupatikana.");
      }

      setWarnings(warns);

      if (warns.length === 4) {
        setErr("Imeshindikana kupata taarifa zote kutoka kwenye server.");
      }
    } catch (error) {
      console.error("[FinancialStatement] Load error:", error);
      setErr(getErrorMessage(error));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ----------------------------------------------------------
  // EFFECT
  // ----------------------------------------------------------

  useEffect(() => {
    void load();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChurchId, m]);

  // ----------------------------------------------------------
  // ACTIVE CHURCH
  // ----------------------------------------------------------

  const activeChurch = useMemo(
    () =>
      churches.find(
        (church) => church.id === activeChurchId
      ) || churches[0],
    [churches, activeChurchId]
  );

  // ----------------------------------------------------------
  // FILTER ENTRIES BY MONTH AND CHURCH
  // ----------------------------------------------------------

  const monthlyEntries = useMemo(
    () =>
      entries.filter(
        (entry) =>
          entry.month === m &&
          (!activeChurchId || entry.church === activeChurchId)
      ),
    [entries, m, activeChurchId]
  );

  // ----------------------------------------------------------
  // FILTER EXPENSES BY MONTH AND CHURCH
  // ----------------------------------------------------------

  const monthlyExpenses = useMemo(
    () =>
      expenses.filter(
        (expense) =>
          expense.month === m &&
          (!activeChurchId || expense.church === activeChurchId)
      ),
    [expenses, m, activeChurchId]
  );

  // ============================================================
  // SEC BREAKDOWN
  // ============================================================

  const financialSummary = useMemo<FinancialSummary>(() => {
    let tithe = 0;
    let sadakaSEC = 0;
    let camps = 0;
    let specials = 0;

    for (const entry of monthlyEntries) {
      tithe += toNumber(entry.tithe);

      sadakaSEC +=
        toNumber(entry.sadaka_total) * 0.5;

      camps += toNumber(entry.camps_sec);

      specials += (
        entry.special_offerings || []
      ).reduce(
        (sum, offering) =>
          sum + toNumber(offering.amount),
        0
      );
    }

    return {
      tithe,
      sadakaSEC,
      camps,
      specials,
      total:
        tithe +
        sadakaSEC +
        camps +
        specials,
    };
  }, [monthlyEntries]);

  // ============================================================
  // CHURCH INCOME
  // ============================================================

  const sadakaChurch = useMemo(
    () =>
      monthlyEntries.reduce(
        (sum, entry) =>
          sum + toNumber(entry.sadaka_total) * 0.5,
        0
      ),
    [monthlyEntries]
  );

  const campsLocal = useMemo(
    () =>
      monthlyEntries.reduce(
        (sum, entry) =>
          sum + toNumber(entry.camps_local),
        0
      ),
    [monthlyEntries]
  );

  // ============================================================
  // EXPENSES
  // ============================================================

  const totalExpenses = useMemo(
    () =>
      monthlyExpenses.reduce(
        (sum, expense) =>
          sum + toNumber(expense.amount),
        0
      ),
    [monthlyExpenses]
  );

  // ============================================================
  // TOTAL INCOME AND BALANCE
  // ============================================================

  const totalIncome =
    financialSummary.tithe +
    sadakaChurch +
    financialSummary.camps +
    financialSummary.specials +
    campsLocal;

  const netBalance = totalIncome - totalExpenses;

  // ============================================================
  // DEPARTMENT SUMMARY
  // ============================================================

  const departmentRows = useMemo<DepartmentRow[]>(() => {
    return departments.map((department) => {
      let income = 0;

      // Department income
      for (const entry of monthlyEntries) {
        if (department.is_auto_sadaka) {
          income +=
            toNumber(entry.sadaka_total) * 0.5;
        }

        const departmentIncome =
          entry.dept_incomes?.find(
            (item) =>
              item.department === department.id
          );

        if (departmentIncome) {
          income += toNumber(departmentIncome.amount);
        }
      }

      // Department expenses
      const spent = monthlyExpenses
        .filter(
          (expense) =>
            expense.department === department.id
        )
        .reduce(
          (sum, expense) =>
            sum + toNumber(expense.amount),
          0
        );

      const opening = 0;
      const closing = opening + income - spent;

      return {
        account: department,
        balance: {
          opening,
          income,
          spent,
          closing,
        },
      };
    });
  }, [departments, monthlyEntries, monthlyExpenses]);

  // ============================================================
  // GRAND TOTALS
  // ============================================================

  const grandOpening = departmentRows.reduce(
    (sum, row) => sum + row.balance.opening,
    0
  );

  const grandIncome = departmentRows.reduce(
    (sum, row) => sum + row.balance.income,
    0
  );

  const grandSpent = departmentRows.reduce(
    (sum, row) => sum + row.balance.spent,
    0
  );

  const grandClosing = departmentRows.reduce(
    (sum, row) => sum + row.balance.closing,
    0
  );

  // ============================================================
  // DEPARTMENT NAME
  // ============================================================

  const getDepartmentName = (id: string): string => {
    return (
      departments.find(
        (department) => department.id === id
      )?.name || id
    );
  };

  // ============================================================
  // LOADING SCREEN
  // ============================================================

  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader
          className="animate-spin mr-2"
          size={20}
        />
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
          <FiFileText
            className="text-brand-600"
            size={22}
          />

          <div>
            <h1 className="page-title mb-0">
              Financial Statement
            </h1>

            <p className="text-xs text-slate-500">
              {activeChurch?.name || "Kanisa"}
              {activeChurch?.address &&
                ` · ${activeChurch.address}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 print:hidden">

          {/* MONTH FILTER */}
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2 py-1">
            <FiCalendar
              className="text-slate-400"
              size={14}
            />

            <input
              type="month"
              className="bg-transparent outline-none text-sm text-slate-700"
              value={m}
              onChange={(event) =>
                setM(event.target.value)
              }
            />
          </div>

          {/* REFRESH */}
          <button
            type="button"
            onClick={() => void load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1 text-xs disabled:opacity-50"
          >
            <FiRefreshCw
              size={14}
              className={
                refreshing ? "animate-spin" : ""
              }
            />
            Refresh
          </button>

          {/* PRINT */}
          <button
            type="button"
            className="btn inline-flex items-center gap-1"
            onClick={() => window.print()}
          >
            <FiPrinter size={14} />
            Chapisha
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
                <li key={index}>
                  {warning}
                </li>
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

        <SummaryCard
          icon={<FiTrendingUp size={18} />}
          label="Mapato Yote"
          value={formatMoney(totalIncome)}
          tone="green"
        />

        <SummaryCard
          icon={<FiTrendingDown size={18} />}
          label="Matumizi Yote"
          value={formatMoney(totalExpenses)}
          tone="red"
        />

        <SummaryCard
          icon={<FiPieChart size={18} />}
          label="Salio"
          value={formatMoney(netBalance)}
          tone={
            netBalance >= 0 ? "brand" : "red"
          }
        />

      </div>

      {/* MAPATO */}
      <Section
        title="Mapato Yote"
        icon={<FiTrendingUp size={16} />}
      >
        <Row
          label="Zaka (SEC)"
          value={formatMoney(financialSummary.tithe)}
        />

        <Row
          label="Sadaka — Sehemu ya Kanisa (50%)"
          value={formatMoney(sadakaChurch)}
        />

        <Row
          label="Makambi (SEC)"
          value={formatMoney(financialSummary.camps)}
        />

        <Row
          label="Makambi (Kanisa)"
          value={formatMoney(campsLocal)}
        />

        <Row
          label="Sadaka Maalum"
          value={formatMoney(financialSummary.specials)}
        />

        <Row
          label="JUMLA YA MAPATO"
          value={formatMoney(totalIncome)}
          bold
        />
      </Section>

      {/* MATUMIZI */}
      <Section
        title="Matumizi Yote"
        icon={<FiTrendingDown size={16} />}
      >
        {monthlyExpenses.length === 0 ? (
          <div className="px-4 py-3 text-sm text-slate-400">
            Hakuna matumizi mwezi huu.
          </div>
        ) : (
          monthlyExpenses.map((expense) => (
            <Row
              key={expense.id}
              label={`${getDepartmentName(
                expense.department
              )} — ${expense.reason || "matumizi"}`}
              value={formatMoney(expense.amount)}
            />
          ))
        )}

        <Row
          label="JUMLA YA MATUMIZI"
          value={formatMoney(totalExpenses)}
          bold
        />
      </Section>

      {/* MUHTASARI WA KILA IDARA */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">

        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-brand-50">
          <FiBriefcase
            size={16}
            className="text-brand-700"
          />

          <h2 className="font-semibold text-brand-800 text-sm">
            Muhtasari wa Kila Idara
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">

            <thead className="bg-slate-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase">
                  Idara
                </th>

                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">
                  Salio Lililopita
                </th>

                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">
                  Mapato
                </th>

                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">
                  Matumizi
                </th>

                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">
                  Salio la Mwisho
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {departmentRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="p-5 text-center text-slate-400"
                  >
                    Hakuna taarifa za idara zilizopatikana.
                  </td>
                </tr>
              ) : (
                departmentRows.map(
                  ({ account, balance }) => (
                    <tr
                      key={account.id}
                      className="hover:bg-brand-50/40"
                    >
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
                        {formatMoney(balance.opening)}
                      </td>

                      <td className="p-3 text-right text-emerald-700 font-medium">
                        {formatMoney(balance.income)}
                      </td>

                      <td className="p-3 text-right text-red-700 font-medium">
                        {formatMoney(balance.spent)}
                      </td>

                      <td className="p-3 text-right font-semibold text-slate-800">
                        {formatMoney(balance.closing)}
                      </td>
                    </tr>
                  )
                )
              )}

            </tbody>

            <tfoot className="bg-brand-50">
              <tr>
                <td className="p-3 font-bold text-brand-900">
                  JUMLA
                </td>

                <td className="p-3 text-right font-bold text-brand-900">
                  {formatMoney(grandOpening)}
                </td>

                <td className="p-3 text-right font-bold text-brand-900">
                  {formatMoney(grandIncome)}
                </td>

                <td className="p-3 text-right font-bold text-brand-900">
                  {formatMoney(grandSpent)}
                </td>

                <td className="p-3 text-right font-bold text-brand-900">
                  {formatMoney(grandClosing)}
                </td>
              </tr>
            </tfoot>

          </table>
        </div>
      </div>

      {/* SIGNATURES - PRINT ONLY */}
      <div className="hidden print:block mt-10">

        <div className="text-center text-xs mb-6">
          <div className="font-bold text-base">
            {activeChurch?.name || "Kanisa"}
          </div>

          <div>
            {activeChurch?.address || ""}
          </div>

          <div>
            Financial Statement · {m}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 text-xs text-center">
          <div className="border-t pt-1">
            Mweka Hazina
          </div>

          <div className="border-t pt-1">
            Mchungaji
          </div>

          <div className="border-t pt-1">
            Katibu
          </div>
        </div>

      </div>

    </div>
  );
}

// ============================================================
// SUMMARY CARD
// ============================================================

function SummaryCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  tone: "brand" | "green" | "red";
}) {
  const toneMap = {
    brand:
      "bg-gradient-to-r from-brand-600 to-brand-500 text-white",
    green:
      "bg-emerald-50 border-emerald-200 text-emerald-800",
    red:
      "bg-red-50 border-red-200 text-red-800",
  };

  return (
    <div
      className={`rounded-xl shadow-sm p-4 ${
        toneMap[tone]
      } ${
        tone === "brand" ? "" : "border"
      }`}
    >
      <div className="flex items-center gap-1.5 text-xs font-medium opacity-80">
        {icon}
        {label}
      </div>

      <div className="text-xl font-bold mt-1">
        {value}
      </div>
    </div>
  );
}

// ============================================================
// SECTION
// ============================================================

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">

      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-brand-50">
        <span className="text-brand-700">
          {icon}
        </span>

        <h2 className="font-semibold text-brand-800 text-sm">
          {title}
        </h2>
      </div>

      <div className="divide-y divide-slate-100">
        {children}
      </div>

    </div>
  );
}

// ============================================================
// ROW
// ============================================================

function Row({
  label,
  value,
  bold,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm ${
        bold
          ? "bg-brand-50 font-bold text-brand-900"
          : "hover:bg-brand-50/40"
      }`}
    >
      <span
        className={
          bold ? "" : "text-slate-600"
        }
      >
        {label}
      </span>

      <span
        className={
          bold
            ? "text-right"
            : "font-medium text-slate-800 text-right"
        }
      >
        {value}
      </span>
    </div>
  );
}
