// ============================================================
// src/pages/church/BankCash.tsx
// ============================================================
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import {
  FiDollarSign,
  FiCreditCard,
  FiCalendar,
  FiRefreshCw,
  FiLoader,
  FiAlertCircle,
  FiInfo,
  FiArrowLeft,
  FiInbox,
  FiFileText,
  FiPaperclip,
  FiEye,
  FiX,
  FiImage,
  FiAlertTriangle,
  FiCheckCircle,
  FiFilter,
} from "react-icons/fi";
import { api } from "../../lib/api";
import StatCard from "../../components/StatCard";
import { money, currentMonth } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Church = {
  id: string;
  name: string;
  code: string;
};

type Attachment = {
  id?: string;
  name: string;
  data: string;
  type: string;
  size: number;
};

type Expense = {
  id: string;
  church: string;
  month: string;
  date: string;
  amount: string | number;
  payment_method: "BANK" | "CASH";
  department: string;
  reason: string;
  bank_name?: string;
  bank_reference?: string;
  receipt_file?: string;
  deposit_slip_file?: string;
  attachment_files?: Attachment[];
};

type MissingFilter = "ALL" | "HAS_RECEIPT" | "NO_RECEIPT" | "NO_SLIP";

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

async function safeGet<T>(url: string, config?: { params?: Record<string, unknown> }): Promise<T[]> {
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
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status && [401, 403, 404].includes(status)) {
      console.warn(`[BankCash] ${url} -> ${status} (ignored)`);
      return [];
    }
    throw error;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function BankCash() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );
  const [month, setMonth] = useState(currentMonth());

  // Filters
  const [methodFilter, setMethodFilter] = useState<"" | "BANK" | "CASH">("");
  const [missingFilter, setMissingFilter] = useState<MissingFilter>("ALL");

  // Viewer
  const [viewingExpense, setViewingExpense] = useState<Expense | null>(null);

  // ============================================================
  // LOAD
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");
    setWarnings([]);

    const params: Record<string, string> = {};
    if (activeChurchId) params.church = activeChurchId;
    if (month) params.month = month;

    const [c, e] = await Promise.allSettled([
      safeGet<Church>("/churches/"),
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

    if (e.status === "fulfilled") setExpenses(e.value);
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
  }, [activeChurchId, month]);

  // ============================================================
  // COMPUTE
  // ============================================================
  const activeChurch = useMemo(
    () => churches.find((c) => c.id === activeChurchId) || churches[0],
    [churches, activeChurchId]
  );

  const me = useMemo(
    () => expenses.filter((x) => x.month === month),
    [expenses, month]
  );

  // Filtered by method + missing
  const filtered = useMemo(() => {
    return me.filter((x) => {
      const matchesMethod = !methodFilter || x.payment_method === methodFilter;
      let matchesMissing = true;
      if (missingFilter === "HAS_RECEIPT") matchesMissing = !!x.receipt_file;
      if (missingFilter === "NO_RECEIPT") matchesMissing = !x.receipt_file;
      if (missingFilter === "NO_SLIP")
        matchesMissing = x.payment_method === "BANK" && !x.deposit_slip_file;
      return matchesMethod && matchesMissing;
    });
  }, [me, methodFilter, missingFilter]);

  const cash = useMemo(
    () =>
      filtered
        .filter((x) => x.payment_method === "CASH")
        .reduce((s, x) => s + toNumber(x.amount), 0),
    [filtered]
  );

  const bank = useMemo(
    () =>
      filtered
        .filter((x) => x.payment_method === "BANK")
        .reduce((s, x) => s + toNumber(x.amount), 0),
    [filtered]
  );

  const total = cash + bank;

  // Missing stats (based on `me`, not filtered)
  const noReceipt = me.filter((x) => !x.receipt_file);
  const noSlip = me.filter(
    (x) => x.payment_method === "BANK" && !x.deposit_slip_file
  );
  const noReceiptAmount = noReceipt.reduce(
    (s, x) => s + toNumber(x.amount),
    0
  );

  const attachmentCount = (x: Expense) =>
    (x.receipt_file ? 1 : 0) +
    (x.deposit_slip_file ? 1 : 0) +
    (x.attachment_files?.length || 0);

  // ============================================================
  // LOADING
  // ============================================================
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia data...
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
          to="/church/expenses"
          className="inline-flex items-center gap-1 hover:text-brand-600"
        >
          <FiArrowLeft size={14} /> Matumizi
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-700 font-medium">Benki vs Mkononi</span>
      </div>

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiDollarSign size={22} />
          </div>
          <div>
            <h1 className="page-title mb-0">Fedha Benki vs Mkononi</h1>
            <p className="text-sm text-slate-500">
              {activeChurch?.name || "Kanisa"} - Mwezi: {month}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1">
            <FiCalendar className="text-slate-400" size={14} />
            <input
              type="month"
              className="bg-transparent outline-none text-sm text-slate-700"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>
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
            <div className="font-semibold">Baadhi ya data haikupatikana:</div>
            <ul className="list-disc list-inside mt-1 text-xs">
              {warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Matumizi kwa Cash" value={money(cash)} tone="yellow" />
        <StatCard label="Matumizi kwa Benki" value={money(bank)} tone="blue" />
        <StatCard label="Jumla ya Matumizi" value={money(total)} tone="red" />
        <div
          className={`rounded-xl border p-4 shadow-sm ${
            noReceipt.length + noSlip.length > 0
              ? "bg-red-50 border-red-200 text-red-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          <div className="text-xs font-medium opacity-70 flex items-center gap-1">
            <FiAlertTriangle size={14} /> Zisizo na Risiti
          </div>
          <div className="text-xl font-bold mt-1">
            {noReceipt.length}
            {noSlip.length > 0 && (
              <span className="text-xs font-normal ml-1">
                +{noSlip.length} slip
              </span>
            )}
          </div>
          <div className="text-[10px] opacity-80 mt-0.5">
            {money(noReceiptAmount)}
          </div>
        </div>
      </div>

      {/* ALERT - kama kuna zisizo na risiti */}
      {noReceipt.length > 0 && (
        <div className="flex items-start gap-2 bg-red-50 text-red-800 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertTriangle size={16} className="mt-0.5 shrink-0" />
          <div>
            <div className="font-semibold">
              Matumizi {noReceipt.length} hayana risiti
            </div>
            <p className="text-xs mt-1">
              Mhasibu anahitaji kuongeza risiti kwa matumizi haya. Bonyeza
              kichujio cha "Zisizo na Risiti" kuona.
            </p>
          </div>
        </div>
      )}

      {/* FILTERS */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col lg:flex-row gap-2">
        <div className="flex items-center gap-2">
          <FiCreditCard className="text-slate-400" size={16} />
          <select
            className="input lg:max-w-[150px]"
            value={methodFilter}
            onChange={(e) =>
              setMethodFilter(e.target.value as "" | "BANK" | "CASH")
            }
          >
            <option value="">Njia zote</option>
            <option value="BANK">Bank</option>
            <option value="CASH">Cash</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <FiFilter className="text-slate-400" size={16} />
          <select
            className="input lg:max-w-[220px]"
            value={missingFilter}
            onChange={(e) =>
              setMissingFilter(e.target.value as MissingFilter)
            }
          >
            <option value="ALL">Zote</option>
            <option value="HAS_RECEIPT">Zilizo na Risiti</option>
            <option value="NO_RECEIPT">Zisizo na Risiti</option>
            <option value="NO_SLIP">Zisizo na Bank Slip</option>
          </select>
        </div>

        <div className="flex-1 flex items-center justify-end text-xs text-slate-500">
          {filtered.length} rekodi
        </div>
      </div>

      {/* DETAILED BREAKDOWN */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <FiCreditCard className="text-amber-700" size={20} />
            <h2 className="font-semibold text-amber-900">
              Fedha Mkononi (Cash)
            </h2>
          </div>
          <div className="text-3xl font-bold text-amber-900">
            {money(cash)}
          </div>
          <div className="text-xs text-amber-700 mt-1">
            {filtered.filter((x) => x.payment_method === "CASH").length} rekodi
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <FiCreditCard className="text-blue-700" size={20} />
            <h2 className="font-semibold text-blue-900">Fedha Benki (Bank)</h2>
          </div>
          <div className="text-3xl font-bold text-blue-900">{money(bank)}</div>
          <div className="text-xs text-blue-700 mt-1">
            {filtered.filter((x) => x.payment_method === "BANK").length} rekodi
          </div>
        </div>
      </div>

      {/* TRANSACTIONS TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 bg-brand-50 flex items-center justify-between">
          <h2 className="font-semibold text-brand-800 text-sm">
            Miamala ya Mwezi - {month}
          </h2>
          <span className="text-xs text-slate-500">
            {filtered.length} / {me.length} rekodi
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            <FiInbox size={32} className="mx-auto mb-2 text-slate-300" />
            <p className="text-sm">
              Hakuna miamala inayolingana na vichujio.
            </p>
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
                    Njia
                  </th>
                  <th className="p-3 font-semibold text-slate-700 text-xs uppercase">
                    Bank Ref
                  </th>
                  <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-center">
                    Viambatanisho
                  </th>
                  <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">
                    Kiasi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered
                  .slice()
                  .sort((a, b) => (a.date < b.date ? 1 : -1))
                  .map((x) => {
                    const count = attachmentCount(x);
                    return (
                      <tr key={x.id} className="hover:bg-brand-50/50">
                        <td className="p-3 text-slate-600 whitespace-nowrap">
                          {x.date}
                        </td>
                        <td className="p-3 text-slate-700 max-w-[220px] truncate">
                          {x.reason || "Hakuna"}
                        </td>
                        <td className="p-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                              x.payment_method === "BANK"
                                ? "bg-blue-50 text-blue-700 border-blue-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }`}
                          >
                            <FiCreditCard size={11} />
                            {x.payment_method}
                          </span>
                        </td>
                        <td className="p-3">
                          {x.bank_reference ? (
                            <div>
                              <div className="text-[11px] font-mono text-brand-700">
                                {x.bank_reference}
                              </div>
                              {x.bank_name && (
                                <div className="text-[10px] text-slate-500">
                                  {x.bank_name}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Hakuna
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => setViewingExpense(x)}
                            disabled={count === 0}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                              count === 0
                                ? "bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed"
                                : "bg-brand-50 text-brand-700 border-brand-200 hover:bg-brand-100"
                            }`}
                            title={
                              count === 0
                                ? "Hakuna viambatanisho"
                                : "Angalia viambatanisho"
                            }
                          >
                            <FiPaperclip size={11} /> {count}
                          </button>
                          <div className="flex items-center justify-center gap-0.5 mt-1">
                            {x.receipt_file ? (
                              <FiCheckCircle
                                size={10}
                                className="text-emerald-600"
                                title="Risiti ipo"
                              />
                            ) : (
                              <FiAlertTriangle
                                size={10}
                                className="text-red-500"
                                title="Hakuna risiti"
                              />
                            )}
                            {x.payment_method === "BANK" &&
                              (x.deposit_slip_file ? (
                                <FiCheckCircle
                                  size={10}
                                  className="text-blue-600"
                                  title="Slip ipo"
                                />
                              ) : (
                                <FiAlertTriangle
                                  size={10}
                                  className="text-red-500"
                                  title="Hakuna slip"
                                />
                              ))}
                          </div>
                        </td>
                        <td className="p-3 text-right font-semibold text-slate-800">
                          {money(toNumber(x.amount))}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
              <tfoot className="bg-brand-50">
                <tr>
                  <td colSpan={5} className="p-3 font-bold text-brand-900">
                    JUMLA
                  </td>
                  <td className="p-3 text-right font-bold text-brand-900">
                    {money(total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* INFO */}
      <div className="flex items-start gap-2 bg-brand-50 text-brand-800 text-sm px-3 py-2 rounded-lg border border-brand-200">
        <FiInfo size={16} className="mt-0.5 shrink-0" />
        <span>
          Ukurasa huu unaonyesha mgawanyo wa matumizi kati ya <b>Cash</b> na{" "}
          <b>Benki</b>. Tumia vichujio kuona matumizi ambayo hayana risiti au
          bank slip.
        </span>
      </div>

      {/* VIEWER MODAL */}
      {viewingExpense && (
        <AttachmentsModal
          expense={viewingExpense}
          onClose={() => setViewingExpense(null)}
        />
      )}
    </div>
  );
}

// ============================================================
// ATTACHMENTS MODAL
// ============================================================
function AttachmentsModal({
  expense,
  onClose,
}: {
  expense: Expense;
  onClose: () => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);

  type AttachmentRow = {
    name: string;
    data: string;
    icon: ReactNode;
  };

  const rows: AttachmentRow[] = [];

  if (expense.receipt_file) {
    rows.push({
      name: "Risiti",
      data: expense.receipt_file,
      icon: <FiFileText size={18} />,
    });
  }
  if (expense.deposit_slip_file) {
    rows.push({
      name: "Bank Deposit Slip",
      data: expense.deposit_slip_file,
      icon: <FiCreditCard size={18} />,
    });
  }
  (expense.attachment_files || []).forEach((a, i) => {
    rows.push({
      name: a.name || `Kiambatisho ${i + 1}`,
      data: a.data,
      icon: <FiImage size={18} />,
    });
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-brand-700 text-white p-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-bold text-lg flex items-center gap-2">
              <FiPaperclip size={18} /> Viambatanisho
            </h3>
            <p className="text-xs text-white/80 mt-1">
              {expense.date} / {money(toNumber(expense.amount))} /{" "}
              {expense.payment_method}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/20"
          >
            <FiX size={20} />
          </button>
        </div>

        {expense.payment_method === "BANK" && (
          <div className="bg-blue-50 border-b border-blue-100 p-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-500">Bank:</span>{" "}
                <span className="font-semibold">
                  {expense.bank_name || "Hakuna"}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Reference:</span>{" "}
                <span className="font-mono font-semibold">
                  {expense.bank_reference || "Hakuna"}
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4">
          {rows.length === 0 ? (
            <div className="text-center text-slate-400 py-10">
              <FiInbox size={32} className="mx-auto mb-2 text-slate-300" />
              <p className="text-sm">Hakuna viambatanisho vilivyowekwa.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {rows.map((a, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3"
                >
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-brand-100 text-brand-700">
                    {a.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-800 truncate">
                      {a.name}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {a.data.startsWith("data:image/") ? "Picha" : "PDF"}
                    </div>
                  </div>
                  <button
                    onClick={() => setPreview(a.data)}
                    className="btn inline-flex items-center gap-1 text-xs"
                  >
                    <FiEye size={12} /> Angalia
                  </button>
                  <a
                    href={a.data}
                    download={a.name}
                    className="btn inline-flex items-center gap-1 text-xs"
                  >
                    Pakua
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-slate-100 flex justify-end">
          <button className="btn" onClick={onClose}>
            Funga
          </button>
        </div>
      </div>

      {preview && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/80 flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setPreview(null);
          }}
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h4 className="font-semibold">Hakiki ya Faili</h4>
              <button
                onClick={() => setPreview(null)}
                className="p-1 rounded hover:bg-slate-100"
              >
                <FiX size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-slate-50">
              {preview.startsWith("data:image/") ? (
                <img
                  src={preview}
                  alt="Preview"
                  className="max-w-full mx-auto rounded shadow"
                />
              ) : (
                <iframe
                  src={preview}
                  title="PDF"
                  className="w-full h-[70vh] rounded shadow"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}