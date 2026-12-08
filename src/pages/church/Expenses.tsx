import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiTrendingDown, FiPlus, FiSearch, FiCalendar, FiBriefcase,
  FiCreditCard, FiDollarSign, FiInbox, FiFileText,
  FiRefreshCw, FiLoader, FiAlertCircle, FiInfo,
  FiEye, FiX, FiImage, FiPaperclip, FiAlertTriangle,
  FiEdit, FiTrash2, FiSave, FiUpload, FiCheckCircle,
} from "react-icons/fi";
import { api } from "../../lib/api";
import { money, currentMonth } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Department = { id: string; name: string; is_auto_sadaka: boolean };
type Church = { id: string; name: string; code: string };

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
  amount: string | number;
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

async function safeGet<T>(url: string, config?: any): Promise<T[]> {
  try {
    const { data } = await api.get(url, config);
    if (Array.isArray(data)) return data as T[];
    if (data?.results && Array.isArray(data.results)) return data.results as T[];
    return [];
  } catch (err: any) {
    if ([401, 403, 404].includes(err?.response?.status)) return [];
    throw err;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function Expenses() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [success, setSuccess] = useState("");

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );

  const [q, setQ] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [deptId, setDeptId] = useState("");
  const [methodFilter, setMethodFilter] = useState<"" | "BANK" | "CASH">("");

  // Modals
  const [viewingExpense, setViewingExpense] = useState<Expense | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);

  // Selection
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deletingBulk, setDeletingBulk] = useState(false);

  // Toast
  const showSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(""), 2500);
  };

  // ============================================================
  // LOAD
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");
    setWarnings([]);

    const params: any = {};
    if (activeChurchId) params.church = activeChurchId;
    if (month) params.month = month;

    const [c, d, e] = await Promise.allSettled([
      safeGet<Church>("/churches/"),
      safeGet<Department>("/departments/"),
      safeGet<Expense>("/expenses/", { params }),
    ]);

    const warns: string[] = [];

    if (c.status === "fulfilled") {
      setChurches(c.value);
      if (!activeChurchId && c.value.length > 0) {
        setActiveChurchId(c.value[0].id);
        localStorage.setItem("lcts:activeChurchId", c.value[0].id);
      }
    } else { setChurches([]); warns.push("Makanisa hayakupatikana."); }

    if (d.status === "fulfilled") setDepartments(d.value);
    else { setDepartments([]); warns.push("Idara hazikupatikana."); }

    if (e.status === "fulfilled") setExpenses(e.value);
    else { setExpenses([]); warns.push("Matumizi hayakupatikana."); }

    if (warns.length) setWarnings(warns);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { load(); }, [activeChurchId, month]);

  // ============================================================
  // COMPUTE
  // ============================================================
  const activeChurch = useMemo(
    () => churches.find((c) => c.id === activeChurchId) || churches[0],
    [churches, activeChurchId]
  );

  const months = useMemo(
    () => Array.from(new Set(expenses.map((x) => x.month))).sort().reverse(),
    [expenses]
  );

  const filtered = useMemo(() => {
    return expenses
      .filter((x) => {
        const matchesMonth = !month || x.month === month;
        const matchesDept = !deptId || x.department === deptId;
        const matchesMethod = !methodFilter || x.payment_method === methodFilter;
        const matchesQ =
          !q ||
          (x.reason || "").toLowerCase().includes(q.toLowerCase()) ||
          (x.voucher_no || "").toLowerCase().includes(q.toLowerCase()) ||
          (x.bank_reference || "").toLowerCase().includes(q.toLowerCase());
        return matchesMonth && matchesDept && matchesMethod && matchesQ;
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [expenses, q, month, deptId, methodFilter]);

  const total = filtered.reduce((s, x) => s + Number(x.amount), 0);
  const cashTotal = filtered.filter((x) => x.payment_method === "CASH").reduce((s, x) => s + Number(x.amount), 0);
  const bankTotal = filtered.filter((x) => x.payment_method === "BANK").reduce((s, x) => s + Number(x.amount), 0);
  const withoutReceipt = filtered.filter((x) => !x.receipt_file).length;
  const withoutSlip = filtered.filter((x) => x.payment_method === "BANK" && !x.deposit_slip_file).length;

  const manualDepartments = departments.filter((d) => !d.is_auto_sadaka);
  const getDeptName = (id: string) => departments.find((d) => d.id === id)?.name || id;

  const attachmentCount = (x: Expense) =>
    (x.receipt_file ? 1 : 0) + (x.deposit_slip_file ? 1 : 0) + (x.attachment_files?.length || 0);

  // ============================================================
  // UPDATE
  // ============================================================
  const handleUpdate = async (updated: Expense) => {
    try {
      await api.put(`/expenses/${updated.id}/`, updated);
      setEditingExpense(null);
      await load(true);
      showSuccess("Matumizi yamehaririwa kikamilifu.");
    } catch (e: any) {
      setErr(e?.response?.data?.detail || "Imeshindwa kuhariri.");
    }
  };

  // ============================================================
  // DELETE
  // ============================================================
  const handleDelete = async () => {
    if (!deletingExpense) return;
    try {
      await api.delete(`/expenses/${deletingExpense.id}/`);
      setDeletingExpense(null);
      await load(true);
      showSuccess("Matumizi yamefutwa.");
    } catch (e: any) {
      setErr(e?.response?.data?.detail || "Imeshindwa kufuta.");
    }
  };

  // ============================================================
  // BULK DELETE
  // ============================================================
  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    try {
      await Promise.all(
        Array.from(selected).map((id) => api.delete(`/expenses/${id}/`))
      );
      setSelected(new Set());
      setDeletingBulk(false);
      await load(true);
      showSuccess(`Matumizi ${selected.size} yamefutwa.`);
    } catch (e: any) {
      setErr(e?.response?.data?.detail || "Imeshindwa kufuta baadhi.");
    }
  };

  // ============================================================
  // SELECTION
  // ============================================================
  const toggleSelect = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((x) => x.id)));
  };

  // ============================================================
  // LOADING
  // ============================================================
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} /> Inapakia matumizi...
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-4">
      {/* SUCCESS TOAST */}
      {success && (
        <div className="fixed bottom-4 right-4 z-50 bg-emerald-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
          <FiCheckCircle size={16} /> {success}
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiTrendingDown className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">Matumizi — {activeChurch?.name || "Kanisa"}</h1>
            <p className="text-xs text-slate-500">{filtered.length} rekodi · Jumla: {money(total)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => load(true)} disabled={refreshing} className="btn inline-flex items-center gap-1.5 text-xs">
            <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} /> Refresh
          </button>
          {selected.size > 0 && (
            <button onClick={() => setDeletingBulk(true)} className="btn-danger inline-flex items-center gap-1.5 text-xs">
              <FiTrash2 size={14} /> Futa ({selected.size})
            </button>
          )}
          <Link to="/church/expenses/new" className="btn-primary inline-flex items-center gap-1.5 w-fit">
            <FiPlus size={16} /> Ongeza Matumizi
          </Link>
        </div>
      </div>

      {/* WARNINGS */}
      {warnings.length > 0 && (
        <div className="flex items-start gap-2 bg-amber-50 text-amber-800 text-sm px-3 py-2 rounded-lg border border-amber-200">
          <FiInfo size={16} className="mt-0.5 shrink-0" />
          <div>
            <div className="font-semibold">Baadhi ya data haikupatikana:</div>
            <ul className="list-disc list-inside mt-1 text-xs">{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
          </div>
        </div>
      )}

      {/* ERROR */}
      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
          <button onClick={() => setErr("")} className="ml-auto"><FiX size={14} /></button>
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium opacity-80"><FiDollarSign size={18} /> Jumla</div>
          <div className="text-xl font-bold mt-1">{money(total)}</div>
        </div>
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl shadow-sm p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium opacity-80"><FiCreditCard size={18} /> Cash</div>
          <div className="text-xl font-bold mt-1">{money(cashTotal)}</div>
        </div>
        <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-xl shadow-sm p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium opacity-80"><FiCreditCard size={18} /> Benki</div>
          <div className="text-xl font-bold mt-1">{money(bankTotal)}</div>
        </div>
        <div className={`rounded-xl shadow-sm p-4 border ${withoutReceipt + withoutSlip > 0 ? "bg-red-50 border-red-200 text-red-800" : "bg-emerald-50 border-emerald-200 text-emerald-800"}`}>
          <div className="flex items-center gap-1.5 text-xs font-medium opacity-80"><FiAlertTriangle size={18} /> Zisizo na Risiti</div>
          <div className="text-xl font-bold mt-1">
            {withoutReceipt}
            {withoutSlip > 0 && <span className="text-xs font-normal ml-1">+{withoutSlip} slip</span>}
          </div>
        </div>
      </div>

      {/* FILTERS */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col lg:flex-row gap-2">
        <div className="flex items-center gap-2">
          <FiCalendar className="text-slate-400" size={16} />
          <select className="input lg:max-w-[150px]" value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">Miezi yote</option>
            {months.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <FiBriefcase className="text-slate-400" size={16} />
          <select className="input lg:max-w-[200px]" value={deptId} onChange={(e) => setDeptId(e.target.value)}>
            <option value="">Idara zote</option>
            {manualDepartments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <FiCreditCard className="text-slate-400" size={16} />
          <select className="input lg:max-w-[150px]" value={methodFilter} onChange={(e) => setMethodFilter(e.target.value as any)}>
            <option value="">Njia zote</option>
            <option value="BANK">Bank</option>
            <option value="CASH">Cash</option>
          </select>
        </div>
        <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 transition">
          <FiSearch className="text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="Tafuta sababu, vocha, au bank ref..."
            className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700" />
        </div>
      </div>

      {/* TABLE */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-400">
          <FiInbox size={40} className="mx-auto mb-2 text-slate-300" />
          <p className="text-sm">Hakuna matumizi yaliyorekodiwa.</p>
          <Link to="/church/expenses/new" className="btn-primary mt-4 inline-flex items-center gap-1">
            <FiPlus size={14} /> Ongeza Matumizi ya Kwanza
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 w-8">
                  <input type="checkbox"
                    checked={selected.size === filtered.length && filtered.length > 0}
                    onChange={toggleAll}
                    className="rounded" />
                </th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Tarehe</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Idara</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Sababu</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Vocha / Bank Ref</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Njia</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Viambatanisho</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Kiasi</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Vitendo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((x) => {
                const count = attachmentCount(x);
                const isSelected = selected.has(x.id);
                return (
                  <tr key={x.id} className={`hover:bg-brand-50/50 ${isSelected ? "bg-brand-50/40" : ""}`}>
                    <td className="p-3">
                      <input type="checkbox" checked={isSelected}
                        onChange={() => toggleSelect(x.id)} className="rounded" />
                    </td>
                    <td className="p-3 text-slate-600 whitespace-nowrap">{x.date}</td>
                    <td className="p-3">
                      <span className="inline-flex items-center gap-1.5 text-slate-700">
                        <FiBriefcase className="text-slate-400" size={13} />
                        {getDeptName(x.department)}
                      </span>
                    </td>
                    <td className="p-3 text-slate-700 max-w-[200px] truncate">{x.reason || "—"}</td>
                    <td className="p-3">
                      <div className="text-xs text-slate-500 font-mono">{x.voucher_no || "—"}</div>
                      {x.bank_reference && <div className="text-[10px] text-brand-600 font-mono mt-0.5">Bank: {x.bank_reference}</div>}
                      {x.bank_name && <div className="text-[10px] text-slate-500 mt-0.5">{x.bank_name}</div>}
                    </td>
                    <td className="p-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${x.payment_method === "BANK" ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                        <FiCreditCard size={11} /> {x.payment_method}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <button type="button" onClick={() => setViewingExpense(x)}
                        disabled={count === 0}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border ${count === 0 ? "bg-slate-50 text-slate-400 border-slate-200" : "bg-brand-50 text-brand-700 border-brand-200 hover:bg-brand-100"}`}>
                        <FiPaperclip size={11} /> {count}
                      </button>
                    </td>
                    <td className="p-3 text-right font-semibold text-slate-800">{money(x.amount)}</td>
                    <td className="p-3">
                      <div className="flex items-center justify-center gap-1">
                        <button title="Angalia" onClick={() => setViewingExpense(x)}
                          className="p-1.5 rounded hover:bg-brand-50 text-brand-600">
                          <FiEye size={14} />
                        </button>
                        <button title="Hariri" onClick={() => setEditingExpense(x)}
                          className="p-1.5 rounded hover:bg-amber-50 text-amber-600">
                          <FiEdit size={14} />
                        </button>
                        <button title="Futa" onClick={() => setDeletingExpense(x)}
                          className="p-1.5 rounded hover:bg-red-50 text-red-600">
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
                <td colSpan={7} className="p-3 font-bold text-brand-900">JUMLA</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(total)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* MODALS */}
      {viewingExpense && (
        <AttachmentsModal
          expense={viewingExpense}
          departmentName={getDeptName(viewingExpense.department)}
          onClose={() => setViewingExpense(null)}
        />
      )}

      {editingExpense && (
        <EditExpenseModal
          expense={editingExpense}
          departments={manualDepartments}
          onClose={() => setEditingExpense(null)}
          onSave={handleUpdate}
        />
      )}

      {deletingExpense && (
        <DeleteConfirmModal
          title="Futa Matumizi?"
          message={`${getDeptName(deletingExpense.department)} · ${money(deletingExpense.amount)} · ${deletingExpense.reason || "matumizi"}. Kitendo hiki hakiwezi kurudishwa.`}
          onCancel={() => setDeletingExpense(null)}
          onConfirm={handleDelete}
        />
      )}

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
// EDIT MODAL
// ============================================================
function EditExpenseModal({
  expense, departments, onClose, onSave,
}: {
  expense: Expense;
  departments: Department[];
  onClose: () => void;
  onSave: (e: Expense) => void;
}) {
  const [form, setForm] = useState<Expense>(expense);
  const [preview, setPreview] = useState<string | null>(null);
  const receiptRef = useRef<HTMLInputElement>(null);
  const slipRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Expense>(k: K, v: Expense[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result as string);
      r.onerror = rej;
      r.readAsDataURL(file);
    });

  const upload = async (file: File, setter: (v: string) => void) => {
    if (file.size > 2 * 1024 * 1024) { alert("Max 2MB"); return; }
    const data = await fileToBase64(file);
    setter(data);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-brand-50">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <FiEdit size={18} /> Hariri Matumizi
          </h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-200"><FiX size={18} /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Tarehe</span>
              <input type="date" className="input mt-1" value={form.date}
                onChange={(e) => set("date", e.target.value)} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Idara</span>
              <select className="input mt-1" value={form.department}
                onChange={(e) => set("department", e.target.value)}>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Kiasi</span>
              <input type="number" className="input mt-1" value={form.amount}
                onChange={(e) => set("amount", Number(e.target.value))} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Njia</span>
              <select className="input mt-1" value={form.payment_method}
                onChange={(e) => set("payment_method", e.target.value as "BANK" | "CASH")}>
                <option value="CASH">Cash</option>
                <option value="BANK">Bank</option>
              </select>
            </label>
            <label className="block md:col-span-2">
              <span className="text-xs font-medium text-slate-600">Sababu</span>
              <input className="input mt-1" value={form.reason}
                onChange={(e) => set("reason", e.target.value)} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Vocha</span>
              <input className="input mt-1" value={form.voucher_no || ""}
                onChange={(e) => set("voucher_no", e.target.value)} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Aliyeomba</span>
              <input className="input mt-1" value={form.requested_by || ""}
                onChange={(e) => set("requested_by", e.target.value)} />
            </label>
          </div>

          {form.payment_method === "BANK" && (
            <div className="border-t pt-3 space-y-3">
              <div className="text-xs font-semibold text-slate-700">Taarifa za Benki</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="block">
                  <span className="text-xs text-slate-600">Bank</span>
                  <input className="input mt-1" value={form.bank_name || ""}
                    onChange={(e) => set("bank_name", e.target.value)} />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-600">Bank Reference</span>
                  <input className="input mt-1" value={form.bank_reference || ""}
                    onChange={(e) => set("bank_reference", e.target.value)} />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-600">Deposit Date</span>
                  <input type="date" className="input mt-1" value={form.deposit_date || ""}
                    onChange={(e) => set("deposit_date", e.target.value)} />
                </label>
              </div>
            </div>
          )}

          {/* Files */}
          <div className="border-t pt-3 space-y-3">
            <div className="text-xs font-semibold text-slate-700">Viambatanisho</div>

            <div>
              <div className="text-xs text-slate-600 mb-1">Risiti</div>
              {form.receipt_file ? (
                <div className="flex items-center gap-2 bg-slate-50 p-2 rounded">
                  <img src={form.receipt_file} alt="Risiti" className="w-10 h-10 object-cover rounded" />
                  <span className="text-xs text-slate-600 flex-1">Risiti ipo</span>
                  <button onClick={() => setPreview(form.receipt_file || null)} className="btn text-xs">Angalia</button>
                  <button onClick={() => set("receipt_file", "")} className="btn-danger text-xs">Ondoa</button>
                </div>
              ) : (
                <button onClick={() => receiptRef.current?.click()} className="btn w-full">
                  <FiUpload size={12} /> Pakia Risiti
                </button>
              )}
              <input ref={receiptRef} type="file" accept="image/*,application/pdf" className="hidden"
                onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], (v) => set("receipt_file", v))} />
            </div>

            {form.payment_method === "BANK" && (
              <div>
                <div className="text-xs text-slate-600 mb-1">Bank Slip</div>
                {form.deposit_slip_file ? (
                  <div className="flex items-center gap-2 bg-slate-50 p-2 rounded">
                    <img src={form.deposit_slip_file} alt="Slip" className="w-10 h-10 object-cover rounded" />
                    <span className="text-xs text-slate-600 flex-1">Slip ipo</span>
                    <button onClick={() => setPreview(form.deposit_slip_file || null)} className="btn text-xs">Angalia</button>
                    <button onClick={() => set("deposit_slip_file", "")} className="btn-danger text-xs">Ondoa</button>
                  </div>
                ) : (
                  <button onClick={() => slipRef.current?.click()} className="btn w-full">
                    <FiUpload size={12} /> Pakia Bank Slip
                  </button>
                )}
                <input ref={slipRef} type="file" accept="image/*,application/pdf" className="hidden"
                  onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], (v) => set("deposit_slip_file", v))} />
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 px-4 py-3 border-t bg-slate-50">
          <button className="btn" onClick={onClose}>Ghairi</button>
          <button className="btn-primary inline-flex items-center gap-2" onClick={() => onSave(form)}>
            <FiSave size={14} /> Hifadhi
          </button>
        </div>
      </div>

      {preview && (
        <div className="fixed inset-0 z-[60] bg-slate-900/80 flex items-center justify-center p-4" onClick={() => setPreview(null)}>
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between px-4 py-3 border-b">
              <h4 className="font-semibold">Hakiki</h4>
              <button onClick={() => setPreview(null)}><FiX size={18} /></button>
            </div>
            <div className="p-4 overflow-auto flex-1 bg-slate-50">
              {preview.startsWith("data:image/") ? (
                <img src={preview} alt="Preview" className="max-w-full mx-auto rounded" />
              ) : (
                <iframe src={preview} title="PDF" className="w-full h-[70vh] rounded" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// DELETE CONFIRM
// ============================================================
function DeleteConfirmModal({
  title, message, onCancel, onConfirm,
}: { title: string; message: string; onCancel: () => void; onConfirm: () => void }) {
  const [loading, setLoading] = useState(false);
  const handle = async () => {
    setLoading(true);
    await onConfirm();
    setLoading(false);
  };
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5">
        <div className="w-12 h-12 rounded-full bg-red-100 text-red-700 flex items-center justify-center mb-4">
          <FiTrash2 size={22} />
        </div>
        <h3 className="font-bold text-lg text-slate-800">{title}</h3>
        <p className="text-sm text-slate-600 mt-2">{message}</p>
        <div className="flex justify-end gap-2 mt-5">
          <button className="btn" onClick={onCancel} disabled={loading}>Ghairi</button>
          <button className="btn-danger inline-flex items-center gap-1" onClick={handle} disabled={loading}>
            {loading ? <><FiLoader className="animate-spin" size={14} /> Inafuta...</> : <><FiTrash2 size={14} /> Futa</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// ATTACHMENTS MODAL (existing)
// ============================================================
function AttachmentsModal({
  expense, departmentName, onClose,
}: {
  expense: Expense;
  departmentName: string;
  onClose: () => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);

  const attachments = [
    expense.receipt_file && { name: "Risiti", data: expense.receipt_file, icon: <FiFileText size={18} /> },
    expense.deposit_slip_file && { name: "Bank Deposit Slip", data: expense.deposit_slip_file, icon: <FiCreditCard size={18} /> },
    ...(expense.attachment_files || []).map((a, i) => ({ name: a.name || `Kiambatisho ${i + 1}`, data: a.data, icon: <FiImage size={18} /> })),
  ].filter(Boolean) as Array<{ name: string; data: string; icon: React.ReactNode }>;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="bg-brand-700 text-white p-4 flex items-start justify-between">
          <div>
            <h3 className="font-bold text-lg flex items-center gap-2"><FiPaperclip size={18} /> Viambatanisho</h3>
            <p className="text-xs text-white/80 mt-1">{departmentName} · {money(expense.amount)} · {expense.date}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-white/20"><FiX size={20} /></button>
        </div>

        {expense.payment_method === "BANK" && (
          <div className="bg-blue-50 border-b p-3 text-xs grid grid-cols-2 gap-2">
            <div><span className="text-slate-500">Bank:</span> <b>{expense.bank_name || "—"}</b></div>
            <div><span className="text-slate-500">Ref:</span> <b className="font-mono">{expense.bank_reference || "—"}</b></div>
            <div><span className="text-slate-500">Deposit:</span> <b>{expense.deposit_date || "—"}</b></div>
            <div><span className="text-slate-500">Voucher:</span> <b className="font-mono">{expense.voucher_no || "—"}</b></div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4">
          {attachments.length === 0 ? (
            <div className="text-center text-slate-400 py-10">
              <FiInbox size={32} className="mx-auto mb-2 text-slate-300" />
              <p className="text-sm">Hakuna viambatanisho.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {attachments.map((a, i) => (
                <div key={i} className="flex items-center gap-3 bg-slate-50 border rounded-lg p-3">
                  <div className="w-10 h-10 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">{a.icon}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{a.name}</div>
                    <div className="text-[10px] text-slate-500">{a.data.startsWith("data:image/") ? "Picha" : "PDF"}</div>
                  </div>
                  <button onClick={() => setPreview(a.data)} className="btn text-xs"><FiEye size={12} /> Angalia</button>
                  <a href={a.data} download={a.name} className="btn text-xs">Pakua</a>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t flex justify-end">
          <button className="btn" onClick={onClose}>Funga</button>
        </div>
      </div>

      {preview && (
        <div className="fixed inset-0 z-[60] bg-slate-900/80 flex items-center justify-center p-4" onClick={(e) => { e.stopPropagation(); setPreview(null); }}>
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between px-4 py-3 border-b">
              <h4 className="font-semibold">Hakiki</h4>
              <button onClick={() => setPreview(null)}><FiX size={18} /></button>
            </div>
            <div className="p-4 overflow-auto flex-1 bg-slate-50">
              {preview.startsWith("data:image/") ? (
                <img src={preview} alt="Preview" className="max-w-full mx-auto rounded" />
              ) : (
                <iframe src={preview} title="PDF" className="w-full h-[70vh] rounded" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}