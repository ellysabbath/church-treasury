
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import {
  FiTrendingDown,
  FiPlus,
  FiSearch,
  FiCalendar,
  FiBriefcase,
  FiCreditCard,
  FiDollarSign,
  FiInbox,
  FiFileText,
  FiRefreshCw,
  FiLoader,
  FiAlertCircle,
  FiInfo,
  FiEye,
  FiX,
  FiImage,
  FiPaperclip,
  FiAlertTriangle,
  FiEdit,
  FiTrash2,
  FiSave,
  FiUpload,
  FiCheckCircle,
} from "react-icons/fi";
import { api } from "../../lib/api";
import { money, currentMonth } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================

type Amount = string | number;

type Department = {
  id: string;
  name: string;
  is_auto_sadaka: boolean;
};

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
  date: string;
  month: string;
  department: string;
  amount: Amount;
  reason: string;
  voucher_no?: string;
  payment_method: "BANK" | "CASH";
  requested_by?: string | null;
  approved_by?: string | null;
  bank_name?: string;
  bank_reference?: string;
  deposit_date?: string | null;
  receipt_file?: string;
  deposit_slip_file?: string;
  attachment_files?: Attachment[];
};

type ApiError = {
  response?: {
    status?: number;
    data?: {
      detail?: string;
    };
  };
  message?: string;
};

// ============================================================
// HELPERS
// ============================================================

function toNumber(value: Amount | null | undefined): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, "").trim());
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

function formatMoney(value: Amount | null | undefined): string {
  return money(toNumber(value));
}

function getErrorMessage(error: unknown, fallback: string): string {
  const apiError = error as ApiError;
  return apiError.response?.data?.detail || fallback;
}

function extractList<T>(data: unknown): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }

  if (
    typeof data === "object" &&
    data !== null &&
    "results" in data &&
    Array.isArray(data.results)
  ) {
    return data.results as T[];
  }

  return [];
}

async function safeGet<T>(
  url: string,
  config?: { params?: Record<string, string> }
): Promise<T[]> {
  try {
    const response = await api.get(url, config);
    return extractList<T>(response.data);
  } catch (error: unknown) {
    const apiError = error as ApiError;

    if ([401, 403, 404].includes(apiError.response?.status ?? 0)) {
      return [];
    }

    throw error;
  }
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function Expenses() {
  // Data
  const [churches, setChurches] = useState<Church[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  // Loading and messages
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [success, setSuccess] = useState("");

  // Filters
  const [activeChurchId, setActiveChurchId] = useState(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );
  const [q, setQ] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [deptId, setDeptId] = useState("");
  const [methodFilter, setMethodFilter] = useState<
    "" | "BANK" | "CASH"
  >("");

  // Modals
  const [viewingExpense, setViewingExpense] =
    useState<Expense | null>(null);
  const [editingExpense, setEditingExpense] =
    useState<Expense | null>(null);
  const [deletingExpense, setDeletingExpense] =
    useState<Expense | null>(null);

  // Bulk selection
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deletingBulk, setDeletingBulk] = useState(false);

  // ==========================================================
  // SUCCESS MESSAGE
  // ==========================================================

  const showSuccess = (message: string) => {
    setSuccess(message);
    window.setTimeout(() => setSuccess(""), 2500);
  };

  // ==========================================================
  // LOAD DATA
  // ==========================================================

  const load = async (silent = false) => {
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

    if (month) {
      params.month = month;
    }

    const [churchResult, departmentResult, expenseResult] =
      await Promise.allSettled([
        safeGet<Church>("/churches/"),
        safeGet<Department>("/departments/"),
        safeGet<Expense>("/expenses/", { params }),
      ]);

    const newWarnings: string[] = [];

    if (churchResult.status === "fulfilled") {
      setChurches(churchResult.value);

      if (!activeChurchId && churchResult.value.length > 0) {
        const firstChurchId = churchResult.value[0].id;
        setActiveChurchId(firstChurchId);
        localStorage.setItem("lcts:activeChurchId", firstChurchId);
      }
    } else {
      setChurches([]);
      newWarnings.push("Makanisa hayakupatikana.");
    }

    if (departmentResult.status === "fulfilled") {
      setDepartments(departmentResult.value);
    } else {
      setDepartments([]);
      newWarnings.push("Idara hazikupatikana.");
    }

    if (expenseResult.status === "fulfilled") {
      setExpenses(expenseResult.value);
    } else {
      setExpenses([]);
      newWarnings.push("Matumizi hayakupatikana.");
    }

    setWarnings(newWarnings);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChurchId, month]);

  // ==========================================================
  // COMPUTED DATA
  // ==========================================================

  const activeChurch = useMemo(
    () =>
      churches.find((church) => church.id === activeChurchId) ||
      churches[0],
    [churches, activeChurchId]
  );

  const months = useMemo(
    () =>
      Array.from(new Set(expenses.map((expense) => expense.month)))
        .sort()
        .reverse(),
    [expenses]
  );

  const filtered = useMemo(() => {
    return expenses
      .filter((expense) => {
        const matchesMonth =
          !month || expense.month === month;

        const matchesDepartment =
          !deptId || expense.department === deptId;

        const matchesMethod =
          !methodFilter ||
          expense.payment_method === methodFilter;

        const search = q.toLowerCase();

        const matchesSearch =
          !q ||
          (expense.reason || "").toLowerCase().includes(search) ||
          (expense.voucher_no || "").toLowerCase().includes(search) ||
          (expense.bank_reference || "").toLowerCase().includes(search);

        return (
          matchesMonth &&
          matchesDepartment &&
          matchesMethod &&
          matchesSearch
        );
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [expenses, q, month, deptId, methodFilter]);

  const total = useMemo(
    () =>
      filtered.reduce(
        (sum, expense) => sum + toNumber(expense.amount),
        0
      ),
    [filtered]
  );

  const cashTotal = useMemo(
    () =>
      filtered
        .filter((expense) => expense.payment_method === "CASH")
        .reduce(
          (sum, expense) => sum + toNumber(expense.amount),
          0
        ),
    [filtered]
  );

  const bankTotal = useMemo(
    () =>
      filtered
        .filter((expense) => expense.payment_method === "BANK")
        .reduce(
          (sum, expense) => sum + toNumber(expense.amount),
          0
        ),
    [filtered]
  );

  const withoutReceipt = filtered.filter(
    (expense) => !expense.receipt_file
  ).length;

  const withoutSlip = filtered.filter(
    (expense) =>
      expense.payment_method === "BANK" &&
      !expense.deposit_slip_file
  ).length;

  const manualDepartments = departments.filter(
    (department) => !department.is_auto_sadaka
  );

  const getDeptName = (id: string): string =>
    departments.find((department) => department.id === id)?.name ||
    id;

  const attachmentCount = (expense: Expense): number =>
    (expense.receipt_file ? 1 : 0) +
    (expense.deposit_slip_file ? 1 : 0) +
    (expense.attachment_files?.length || 0);

  // ==========================================================
  // UPDATE EXPENSE
  // ==========================================================

  const handleUpdate = async (updated: Expense) => {
    try {
      await api.put(`/expenses/${updated.id}/`, updated);

      setEditingExpense(null);
      await load(true);
      showSuccess("Matumizi yamehaririwa kikamilifu.");
    } catch (error: unknown) {
      setErr(getErrorMessage(error, "Imeshindwa kuhariri."));
    }
  };

  // ==========================================================
  // DELETE EXPENSE
  // ==========================================================

  const handleDelete = async () => {
    if (!deletingExpense) return;

    try {
      await api.delete(`/expenses/${deletingExpense.id}/`);

      setDeletingExpense(null);
      await load(true);
      showSuccess("Matumizi yamefutwa.");
    } catch (error: unknown) {
      setErr(getErrorMessage(error, "Imeshindwa kufuta."));
    }
  };

  // ==========================================================
  // BULK DELETE
  // ==========================================================

  const handleBulkDelete = async () => {
    if (selected.size === 0) return;

    const selectedIds = Array.from(selected);

    try {
      await Promise.all(
        selectedIds.map((id) => api.delete(`/expenses/${id}/`))
      );

      setSelected(new Set());
      setDeletingBulk(false);

      await load(true);
      showSuccess(`Matumizi ${selectedIds.length} yamefutwa.`);
    } catch (error: unknown) {
      setErr(
        getErrorMessage(
          error,
          "Imeshindwa kufuta baadhi ya matumizi."
        )
      );
    }
  };

  // ==========================================================
  // SELECTION
  // ==========================================================

  const toggleSelect = (id: string) => {
    setSelected((previous) => {
      const next = new Set(previous);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((expense) => expense.id)));
    }
  };

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia matumizi...
      </div>
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="space-y-4">

      {/* SUCCESS TOAST */}

      {success && (
        <div className="fixed bottom-4 right-4 z-50 bg-emerald-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
          <FiCheckCircle size={16} />
          {success}
        </div>
      )}

      {/* HEADER */}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiTrendingDown className="text-brand-600" size={22} />

          <div>
            <h1 className="page-title mb-0">
              Matumizi — {activeChurch?.name || "Kanisa"}
            </h1>

            <p className="text-xs text-slate-500">
              {filtered.length} rekodi · Jumla: {money(total)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs disabled:opacity-50"
          >
            <FiRefreshCw
              size={14}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          {selected.size > 0 && (
            <button
              type="button"
              onClick={() => setDeletingBulk(true)}
              className="btn-danger inline-flex items-center gap-1.5 text-xs"
            >
              <FiTrash2 size={14} />
              Futa ({selected.size})
            </button>
          )}

          <Link
            to="/church/expenses/new"
            className="btn-primary inline-flex items-center gap-1.5 w-fit"
          >
            <FiPlus size={16} />
            Ongeza Matumizi
          </Link>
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
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />

          <span>{err}</span>

          <button
            type="button"
            onClick={() => setErr("")}
            className="ml-auto"
          >
            <FiX size={14} />
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">

        <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium opacity-80">
            <FiDollarSign size={18} />
            Jumla
          </div>

          <div className="text-xl font-bold mt-1">
            {money(total)}
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl shadow-sm p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium opacity-80">
            <FiCreditCard size={18} />
            Cash
          </div>

          <div className="text-xl font-bold mt-1">
            {money(cashTotal)}
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-xl shadow-sm p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium opacity-80">
            <FiCreditCard size={18} />
            Benki
          </div>

          <div className="text-xl font-bold mt-1">
            {money(bankTotal)}
          </div>
        </div>

        <div
          className={`rounded-xl shadow-sm p-4 border ${
            withoutReceipt + withoutSlip > 0
              ? "bg-red-50 border-red-200 text-red-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-medium opacity-80">
            <FiAlertTriangle size={18} />
            Zisizo na Risiti
          </div>

          <div className="text-xl font-bold mt-1">
            {withoutReceipt}

            {withoutSlip > 0 && (
              <span className="text-xs font-normal ml-1">
                +{withoutSlip} slip
              </span>
            )}
          </div>
        </div>
      </div>

      {/* FILTERS */}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col lg:flex-row gap-2">

        <div className="flex items-center gap-2">
          <FiCalendar className="text-slate-400" size={16} />

          <select
            className="input lg:max-w-[150px]"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
          >
            <option value="">Miezi yote</option>

            {months.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <FiBriefcase className="text-slate-400" size={16} />

          <select
            className="input lg:max-w-[200px]"
            value={deptId}
            onChange={(event) => setDeptId(event.target.value)}
          >
            <option value="">Idara zote</option>

            {manualDepartments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <FiCreditCard className="text-slate-400" size={16} />

          <select
            className="input lg:max-w-[150px]"
            value={methodFilter}
            onChange={(event) =>
              setMethodFilter(event.target.value as "" | "BANK" | "CASH")
            }
          >
            <option value="">Njia zote</option>
            <option value="BANK">Bank</option>
            <option value="CASH">Cash</option>
          </select>
        </div>

        <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 transition">
          <FiSearch className="text-slate-400" />

          <input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Tafuta sababu, vocha, au bank ref..."
            className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700"
          />
        </div>
      </div>

      {/* EXPENSE TABLE */}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-400">
          <FiInbox size={40} className="mx-auto mb-2 text-slate-300" />

          <p className="text-sm">
            Hakuna matumizi yaliyorekodiwa.
          </p>

          <Link
            to="/church/expenses/new"
            className="btn-primary mt-4 inline-flex items-center gap-1"
          >
            <FiPlus size={14} />
            Ongeza Matumizi ya Kwanza
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">

            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 w-8">
                  <input
                    type="checkbox"
                    checked={
                      selected.size === filtered.length &&
                      filtered.length > 0
                    }
                    onChange={toggleAll}
                    className="rounded"
                  />
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Tarehe
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Idara
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Sababu
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Vocha / Bank Ref
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Njia
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">
                  Viambatanisho
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                  Kiasi
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">
                  Vitendo
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filtered.map((expense) => {
                const count = attachmentCount(expense);
                const isSelected = selected.has(expense.id);

                return (
                  <tr
                    key={expense.id}
                    className={`hover:bg-brand-50/50 ${
                      isSelected ? "bg-brand-50/40" : ""
                    }`}
                  >
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(expense.id)}
                        className="rounded"
                      />
                    </td>

                    <td className="p-3 text-slate-600 whitespace-nowrap">
                      {expense.date}
                    </td>

                    <td className="p-3">
                      <span className="inline-flex items-center gap-1.5 text-slate-700">
                        <FiBriefcase className="text-slate-400" size={13} />
                        {getDeptName(expense.department)}
                      </span>
                    </td>

                    <td className="p-3 text-slate-700 max-w-[200px] truncate">
                      {expense.reason || "—"}
                    </td>

                    <td className="p-3">
                      <div className="text-xs text-slate-500 font-mono">
                        {expense.voucher_no || "—"}
                      </div>

                      {expense.bank_reference && (
                        <div className="text-[10px] text-brand-600 font-mono mt-0.5">
                          Bank: {expense.bank_reference}
                        </div>
                      )}

                      {expense.bank_name && (
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {expense.bank_name}
                        </div>
                      )}
                    </td>

                    <td className="p-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                          expense.payment_method === "BANK"
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        <FiCreditCard size={11} />
                        {expense.payment_method}
                      </span>
                    </td>

                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => setViewingExpense(expense)}
                        disabled={count === 0}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border ${
                          count === 0
                            ? "bg-slate-50 text-slate-400 border-slate-200"
                            : "bg-brand-50 text-brand-700 border-brand-200 hover:bg-brand-100"
                        }`}
                      >
                        <FiPaperclip size={11} />
                        {count}
                      </button>
                    </td>

                    <td className="p-3 text-right font-semibold text-slate-800">
                      {formatMoney(expense.amount)}
                    </td>

                    <td className="p-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          title="Angalia"
                          onClick={() => setViewingExpense(expense)}
                          className="p-1.5 rounded hover:bg-brand-50 text-brand-600"
                        >
                          <FiEye size={14} />
                        </button>

                        <button
                          type="button"
                          title="Hariri"
                          onClick={() => setEditingExpense(expense)}
                          className="p-1.5 rounded hover:bg-amber-50 text-amber-600"
                        >
                          <FiEdit size={14} />
                        </button>

                        <button
                          type="button"
                          title="Futa"
                          onClick={() => setDeletingExpense(expense)}
                          className="p-1.5 rounded hover:bg-red-50 text-red-600"
                        >
                          <FiTrash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>

            <tfoot className="bg-brand-50">
              <tr>
                <td colSpan={7} className="p-3 font-bold text-brand-900">
                  JUMLA
                </td>

                <td className="p-3 text-right font-bold text-brand-900">
                  {money(total)}
                </td>

                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* VIEW ATTACHMENTS */}

      {viewingExpense && (
        <AttachmentsModal
          expense={viewingExpense}
          departmentName={getDeptName(viewingExpense.department)}
          onClose={() => setViewingExpense(null)}
        />
      )}

      {/* EDIT EXPENSE */}

      {editingExpense && (
        <EditExpenseModal
          expense={editingExpense}
          departments={manualDepartments}
          onClose={() => setEditingExpense(null)}
          onSave={handleUpdate}
        />
      )}

      {/* DELETE SINGLE */}

      {deletingExpense && (
        <DeleteConfirmModal
          title="Futa Matumizi?"
          message={`${getDeptName(deletingExpense.department)} · ${formatMoney(
            deletingExpense.amount
          )} · ${
            deletingExpense.reason || "matumizi"
          }. Kitendo hiki hakiwezi kurudishwa.`}
          onCancel={() => setDeletingExpense(null)}
          onConfirm={handleDelete}
        />
      )}

      {/* DELETE BULK */}

      {deletingBulk && (
        <DeleteConfirmModal
          title={`Futa Matumizi ${selected.size}?`}
          message={`Una uhakika unataka kufuta matumizi ${selected.size}? Kitendo hiki hakiwezi kurudishwa.`}
          onCancel={() => setDeletingBulk(false)}
          onConfirm={handleBulkDelete}
        />
      )}
    </div>
  );
}

// ============================================================
// EDIT EXPENSE MODAL
// ============================================================

function EditExpenseModal({
  expense,
  departments,
  onClose,
  onSave,
}: {
  expense: Expense;
  departments: Department[];
  onClose: () => void;
  onSave: (expense: Expense) => void;
}) {
  const [form, setForm] = useState<Expense>(expense);
  const [preview, setPreview] = useState<string | null>(null);

  const receiptRef = useRef<HTMLInputElement>(null);
  const slipRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Expense>(
    key: K,
    value: Expense[K]
  ) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("Imeshindwa kusoma faili."));
        }
      };

      reader.onerror = () => reject(new Error("Imeshindwa kusoma faili."));
      reader.readAsDataURL(file);
    });

  const upload = async (
    file: File,
    setter: (value: string) => void
  ) => {
    if (file.size > 2 * 1024 * 1024) {
      alert("Faili lisizidi 2MB.");
      return;
    }

    try {
      const data = await fileToBase64(file);
      setter(data);
    } catch {
      alert("Imeshindwa kupakia faili.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">

        {/* HEADER */}

        <div className="flex items-center justify-between px-4 py-3 border-b bg-brand-50">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <FiEdit size={18} />
            Hariri Matumizi
          </h3>

          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-200"
          >
            <FiX size={18} />
          </button>
        </div>

        {/* FORM */}

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

            <label className="block">
              <span className="text-xs font-medium text-slate-600">
                Tarehe
              </span>

              <input
                type="date"
                className="input mt-1"
                value={form.date}
                onChange={(event) => set("date", event.target.value)}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">
                Idara
              </span>

              <select
                className="input mt-1"
                value={form.department}
                onChange={(event) =>
                  set("department", event.target.value)
                }
              >
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">
                Kiasi
              </span>

              <input
                type="number"
                min="0"
                className="input mt-1"
                value={form.amount}
                onChange={(event) =>
                  set("amount", Number(event.target.value))
                }
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">
                Njia
              </span>

              <select
                className="input mt-1"
                value={form.payment_method}
                onChange={(event) =>
                  set(
                    "payment_method",
                    event.target.value as "BANK" | "CASH"
                  )
                }
              >
                <option value="CASH">Cash</option>
                <option value="BANK">Bank</option>
              </select>
            </label>

            <label className="block md:col-span-2">
              <span className="text-xs font-medium text-slate-600">
                Sababu
              </span>

              <input
                className="input mt-1"
                value={form.reason}
                onChange={(event) => set("reason", event.target.value)}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">
                Vocha
              </span>

              <input
                className="input mt-1"
                value={form.voucher_no || ""}
                onChange={(event) =>
                  set("voucher_no", event.target.value)
                }
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">
                Aliyeomba
              </span>

              <input
                className="input mt-1"
                value={form.requested_by || ""}
                onChange={(event) =>
                  set("requested_by", event.target.value)
                }
              />
            </label>
          </div>

          {/* BANK DETAILS */}

          {form.payment_method === "BANK" && (
            <div className="border-t pt-3 space-y-3">
              <div className="text-xs font-semibold text-slate-700">
                Taarifa za Benki
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="block">
                  <span className="text-xs text-slate-600">Bank</span>

                  <input
                    className="input mt-1"
                    value={form.bank_name || ""}
                    onChange={(event) =>
                      set("bank_name", event.target.value)
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-slate-600">
                    Bank Reference
                  </span>

                  <input
                    className="input mt-1"
                    value={form.bank_reference || ""}
                    onChange={(event) =>
                      set("bank_reference", event.target.value)
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-slate-600">
                    Deposit Date
                  </span>

                  <input
                    type="date"
                    className="input mt-1"
                    value={form.deposit_date || ""}
                    onChange={(event) =>
                      set("deposit_date", event.target.value)
                    }
                  />
                </label>
              </div>
            </div>
          )}

          {/* ATTACHMENTS */}

          <div className="border-t pt-3 space-y-3">
            <div className="text-xs font-semibold text-slate-700">
              Viambatanisho
            </div>

            {/* RECEIPT */}

            <div>
              <div className="text-xs text-slate-600 mb-1">
                Risiti
              </div>

              {form.receipt_file ? (
                <div className="flex items-center gap-2 bg-slate-50 p-2 rounded">
                  <img
                    src={form.receipt_file}
                    alt="Risiti"
                    className="w-10 h-10 object-cover rounded"
                  />

                  <span className="text-xs text-slate-600 flex-1">
                    Risiti ipo
                  </span>

                  <button
                    type="button"
                    onClick={() => setPreview(form.receipt_file || null)}
                    className="btn text-xs"
                  >
                    Angalia
                  </button>

                  <button
                    type="button"
                    onClick={() => set("receipt_file", "")}
                    className="btn-danger text-xs"
                  >
                    Ondoa
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => receiptRef.current?.click()}
                  className="btn w-full"
                >
                  <FiUpload size={12} />
                  Pakia Risiti
                </button>
              )}

              <input
                ref={receiptRef}
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    void upload(file, (value) =>
                      set("receipt_file", value)
                    );
                  }
                  event.target.value = "";
                }}
              />
            </div>

            {/* BANK SLIP */}

            {form.payment_method === "BANK" && (
              <div>
                <div className="text-xs text-slate-600 mb-1">
                  Bank Slip
                </div>

                {form.deposit_slip_file ? (
                  <div className="flex items-center gap-2 bg-slate-50 p-2 rounded">
                    <img
                      src={form.deposit_slip_file}
                      alt="Slip"
                      className="w-10 h-10 object-cover rounded"
                    />

                    <span className="text-xs text-slate-600 flex-1">
                      Slip ipo
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setPreview(form.deposit_slip_file || null)
                      }
                      className="btn text-xs"
                    >
                      Angalia
                    </button>

                    <button
                      type="button"
                      onClick={() => set("deposit_slip_file", "")}
                      className="btn-danger text-xs"
                    >
                      Ondoa
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => slipRef.current?.click()}
                    className="btn w-full"
                  >
                    <FiUpload size={12} />
                    Pakia Bank Slip
                  </button>
                )}

                <input
                  ref={slipRef}
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      void upload(file, (value) =>
                        set("deposit_slip_file", value)
                      );
                    }
                    event.target.value = "";
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {/* FOOTER */}

        <div className="flex justify-end gap-2 px-4 py-3 border-t bg-slate-50">
          <button
            type="button"
            className="btn"
            onClick={onClose}
          >
            Ghairi
          </button>

          <button
            type="button"
            className="btn-primary inline-flex items-center gap-2"
            onClick={() => onSave(form)}
          >
            <FiSave size={14} />
            Hifadhi
          </button>
        </div>
      </div>

      {/* FILE PREVIEW */}

      {preview && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/80 flex items-center justify-center p-4"
          onClick={() => setPreview(null)}
        >
          <div
            className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex justify-between px-4 py-3 border-b">
              <h4 className="font-semibold">Hakiki</h4>

              <button
                type="button"
                onClick={() => setPreview(null)}
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="p-4 overflow-auto flex-1 bg-slate-50">
              {preview.startsWith("data:image/") ? (
                <img
                  src={preview}
                  alt="Preview"
                  className="max-w-full mx-auto rounded"
                />
              ) : (
                <iframe
                  src={preview}
                  title="PDF"
                  className="w-full h-[70vh] rounded"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// DELETE CONFIRM MODAL
// ============================================================

function DeleteConfirmModal({
  title,
  message,
  onCancel,
  onConfirm,
}: {
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    setLoading(true);

    try {
      await onConfirm();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5">

        <div className="w-12 h-12 rounded-full bg-red-100 text-red-700 flex items-center justify-center mb-4">
          <FiTrash2 size={22} />
        </div>

        <h3 className="font-bold text-lg text-slate-800">
          {title}
        </h3>

        <p className="text-sm text-slate-600 mt-2">
          {message}
        </p>

        <div className="flex justify-end gap-2 mt-5">
          <button
            type="button"
            className="btn"
            onClick={onCancel}
            disabled={loading}
          >
            Ghairi
          </button>

          <button
            type="button"
            className="btn-danger inline-flex items-center gap-1"
            onClick={() => void handle()}
            disabled={loading}
          >
            {loading ? (
              <>
                <FiLoader className="animate-spin" size={14} />
                Inafuta...
              </>
            ) : (
              <>
                <FiTrash2 size={14} />
                Futa
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// ATTACHMENTS MODAL
// ============================================================

function AttachmentsModal({
  expense,
  departmentName,
  onClose,
}: {
  expense: Expense;
  departmentName: string;
  onClose: () => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);

  const attachments: {
    name: string;
    data: string;
    icon: ReactNode;
  }[] = [
    ...(expense.receipt_file
      ? [
          {
            name: "Risiti",
            data: expense.receipt_file,
            icon: <FiFileText size={18} />,
          },
        ]
      : []),

    ...(expense.deposit_slip_file
      ? [
          {
            name: "Bank Deposit Slip",
            data: expense.deposit_slip_file,
            icon: <FiCreditCard size={18} />,
          },
        ]
      : []),

    ...(expense.attachment_files || []).map((attachment, index) => ({
      name: attachment.name || `Kiambatisho ${index + 1}`,
      data: attachment.data,
      icon: <FiImage size={18} />,
    })),
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >

        {/* HEADER */}

        <div className="bg-brand-700 text-white p-4 flex items-start justify-between">
          <div>
            <h3 className="font-bold text-lg flex items-center gap-2">
              <FiPaperclip size={18} />
              Viambatanisho
            </h3>

            <p className="text-xs text-white/80 mt-1">
              {departmentName} · {formatMoney(expense.amount)} ·{" "}
              {expense.date}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-white/20"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* BANK DETAILS */}

        {expense.payment_method === "BANK" && (
          <div className="bg-blue-50 border-b p-3 text-xs grid grid-cols-2 gap-2">
            <div>
              <span className="text-slate-500">Bank:</span>{" "}
              <b>{expense.bank_name || "—"}</b>
            </div>

            <div>
              <span className="text-slate-500">Ref:</span>{" "}
              <b className="font-mono">
                {expense.bank_reference || "—"}
              </b>
            </div>

            <div>
              <span className="text-slate-500">Deposit:</span>{" "}
              <b>{expense.deposit_date || "—"}</b>
            </div>

            <div>
              <span className="text-slate-500">Voucher:</span>{" "}
              <b className="font-mono">
                {expense.voucher_no || "—"}
              </b>
            </div>
          </div>
        )}

        {/* ATTACHMENTS LIST */}

        <div className="flex-1 overflow-y-auto p-4">
          {attachments.length === 0 ? (
            <div className="text-center text-slate-400 py-10">
              <FiInbox size={32} className="mx-auto mb-2 text-slate-300" />

              <p className="text-sm">
                Hakuna viambatanisho.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {attachments.map((attachment, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 bg-slate-50 border rounded-lg p-3"
                >
                  <div className="w-10 h-10 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
                    {attachment.icon}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">
                      {attachment.name}
                    </div>

                    <div className="text-[10px] text-slate-500">
                      {attachment.data.startsWith("data:image/")
                        ? "Picha"
                        : "PDF"}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPreview(attachment.data)}
                    className="btn text-xs"
                  >
                    <FiEye size={12} />
                    Angalia
                  </button>

                  <a
                    href={attachment.data}
                    download={attachment.name}
                    className="btn text-xs"
                  >
                    Pakua
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* FOOTER */}

        <div className="px-4 py-3 border-t flex justify-end">
          <button
            type="button"
            className="btn"
            onClick={onClose}
          >
            Funga
          </button>
        </div>
      </div>

      {/* PREVIEW */}

      {preview && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/80 flex items-center justify-center p-4"
          onClick={(event) => {
            event.stopPropagation();
            setPreview(null);
          }}
        >
          <div
            className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex justify-between px-4 py-3 border-b">
              <h4 className="font-semibold">Hakiki</h4>

              <button
                type="button"
                onClick={() => setPreview(null)}
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="p-4 overflow-auto flex-1 bg-slate-50">
              {preview.startsWith("data:image/") ? (
                <img
                  src={preview}
                  alt="Preview"
                  className="max-w-full mx-auto rounded"
                />
              ) : (
                <iframe
                  src={preview}
                  title="PDF"
                  className="w-full h-[70vh] rounded"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
