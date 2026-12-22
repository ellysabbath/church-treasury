// ============================================================
// src/pages/budget/BudgetTracking.tsx
// Ufuatiliaji wa Bajeti - backend driven
// ============================================================
import { useEffect, useMemo, useState } from "react";
import html2pdf from "html2pdf.js";
import {
  FiLoader,
  FiAlertCircle,
  FiCalendar,
  FiDollarSign,
  FiFileText,
  FiInbox,
  FiRefreshCw,
  FiTrendingUp,
  FiDownload,
  FiCheckCircle,
  FiClock,
  FiEdit2,
  FiTrash2,
  FiX,
  FiSave,
} from "react-icons/fi";

import { money } from "../../lib/format";
import { useAuth } from "../../lib/AuthContext";
import { isMchungaji, getChurchFilterParams } from "../../lib/aut";
import {
  fetchBudgets,
  fetchDepartments,
  fetchExpenses,
  
  updateBudget,
  type Budget,
  type Department,
  type Expense,
} from "../../lib/budgetsApi";
import { api } from "../../lib/api";

// ------------------------------------------------------------
// local types
// ------------------------------------------------------------
type BudgetReport = {
  id: string;
  name: string;
  budget: number;
  spent: number;
  balance: number;
  status: string;
  percentage: number;
};

// ------------------------------------------------------------
// helpers
// ------------------------------------------------------------
function budgetStatus(spent: number, budget: number) {
  const pct = budget > 0 ? (spent / budget) * 100 : spent > 0 ? 100 : 0;
  if (pct > 100) return { label: "Imezidi", pct };
  if (pct >= 80) return { label: "Karibu", pct };
  return { label: "Sawa", pct };
}

const safe = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[char];
  });

const getStatusColor = (percentage: number) => {
  if (percentage > 100) return "#b91c1c";
  if (percentage >= 80) return "#d97706";
  return "#047857";
};

function getErrorMessage(error: unknown, fallback: string): string {
  const detail = (error as { response?: { data?: { detail?: unknown } } })
    ?.response?.data?.detail;
  return typeof detail === "string" ? detail : fallback;
}

// ------------------------------------------------------------
// MAIN
// ------------------------------------------------------------
export default function BudgetTracking() {
  const { user, loading: authLoading } = useAuth();
  const mchungaji = isMchungaji(user);

  const [churches, setChurches] = useState<
    { id: string; name: string; code: string }[]
  >([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [budget, setBudget] = useState<Budget | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [err, setErr] = useState("");

  // edit modal
  const [editTarget, setEditTarget] = useState<BudgetReport | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [saving, setSaving] = useState(false);

  // delete confirm
  const [deleteTarget, setDeleteTarget] = useState<BudgetReport | null>(null);
  const [deleting, setDeleting] = useState(false);

  // AUTO church ID
  const [churchId, setChurchId] = useState<string>("");

  const year = String(
    new URLSearchParams(window.location.search).get("year") ||
      new Date().getFullYear()
  );

  // ------------------------------------------------------------
  // load
  // ------------------------------------------------------------
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");

    try {
      // 1. Churches filtered kwa role
      const churchParams = getChurchFilterParams(user);
      const cRes = await api.get("/churches/", { params: churchParams });
      const cs: { id: string; name: string; code: string }[] = Array.isArray(
        cRes.data
      )
        ? cRes.data
        : cRes.data?.results ?? [];
      setChurches(cs);

      // 2. AUTO church ID
      let cid = churchId;
      if (cs.length > 0) {
        if (mchungaji) {
          const exists = cs.find((c) => c.id === churchId);
          if (!exists) {
            cid = cs[0].id;
            setChurchId(cid);
          }
        } else {
          const own = cs.find((c) => c.id === user?.church);
          cid = own?.id ?? cs[0].id;
          setChurchId(cid);
        }
      }

      // 3. Departments
      const ds = await fetchDepartments();
      setDepartments(ds);

      // 4. Budget kwa kanisa hilo
      const bs = cid ? await fetchBudgets(cid, Number(year)) : [];
      const currentBudget = bs.find((b) => b.year === Number(year)) || null;
      setBudget(currentBudget);

      // 5. Expenses
      if (cid) {
        const ex = await fetchExpenses(cid, year);
        setExpenses(ex.filter((e) => String(e.date).startsWith(year)));
      } else {
        setExpenses([]);
      }
    } catch (e: unknown) {
      setErr(getErrorMessage(e, "Imeshindwa kupakia data."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (authLoading || !user) return;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id, year]);

  const church = useMemo(
    () => churches.find((c) => c.id === churchId) || churches[0],
    [churches, churchId]
  );

  // ------------------------------------------------------------
  // reports
  // ------------------------------------------------------------
  const reports: BudgetReport[] = useMemo(() => {
    const budgetMap: Record<string, number> = {};
    budget?.items.forEach((it) => {
      budgetMap[it.department] = Number(it.amount);
    });

    return departments
      .filter((d) => !d.is_auto_sadaka)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((d) => {
        const budgetAmt = budgetMap[d.id] ?? 0;
        const spent = expenses
          .filter((e) => e.department === d.id)
          .reduce((s, e) => s + Number(e.amount || 0), 0);
        const st = budgetStatus(spent, budgetAmt);

        return {
          id: d.id,
          name: d.name,
          budget: budgetAmt,
          spent,
          balance: budgetAmt - spent,
          status: st.label,
          percentage: Number(st.pct) || 0,
        };
      });
  }, [departments, budget, expenses]);

  const totalBudget = reports.reduce((s, r) => s + r.budget, 0);
  const totalSpent = reports.reduce((s, r) => s + r.spent, 0);
  const totalBalance = reports.reduce((s, r) => s + r.balance, 0);
  const overallPercentage =
    totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  // ------------------------------------------------------------
  // EDIT
  // ------------------------------------------------------------
  const openEdit = (report: BudgetReport) => {
    setEditTarget(report);
    setEditAmount(String(report.budget));
    setErr("");
  };

  const closeEdit = () => {
    if (saving) return;
    setEditTarget(null);
    setEditAmount("");
  };

  const saveEdit = async () => {
    if (!editTarget || !budget) return;
    const newAmount = Number(editAmount);
    if (!Number.isFinite(newAmount) || newAmount < 0) {
      setErr("Kiasi si sahihi.");
      return;
    }

    setSaving(true);
    setErr("");
    try {
      const itemsMap: Record<string, number> = {};
      budget.items.forEach((it) => {
        itemsMap[it.department] = Number(it.amount);
      });
      itemsMap[editTarget.id] = newAmount;

      const items = Object.entries(itemsMap).map(([department, amount]) => ({
        department,
        amount,
      }));

      await updateBudget(budget.id, { items });

      setEditTarget(null);
      setEditAmount("");
      await load(true);
    } catch (e: unknown) {
      setErr(getErrorMessage(e, "Imeshindwa kuhifadhi mabadiliko."));
    } finally {
      setSaving(false);
    }
  };

  // ------------------------------------------------------------
  // DELETE
  // ------------------------------------------------------------
  const openDelete = (report: BudgetReport) => {
    setDeleteTarget(report);
    setErr("");
  };

  const closeDelete = () => {
    if (deleting) return;
    setDeleteTarget(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || !budget) return;
    setDeleting(true);
    setErr("");
    try {
      await api.delete(`/budgets/${budget.id}/`);
      setDeleteTarget(null);
      await load(true);
    } catch (e: unknown) {
      setErr(getErrorMessage(e, "Imeshindwa kufuta bajeti."));
    } finally {
      setDeleting(false);
    }
  };

  // ------------------------------------------------------------
  // PDF
  // ------------------------------------------------------------
  const downloadPdf = async () => {
    if (downloading) return;
    setDownloading(true);

    let container: HTMLDivElement | null = null;

    try {
      if (reports.length === 0) {
        alert("Hakuna taarifa za bajeti zilizopatikana.");
        return;
      }

      const tableRows = reports
        .map(
          (report, index) => `
            <tr>
              <td>${index + 1}</td>
              <td class="department">${safe(report.name)}</td>
              <td class="amount">${safe(money(report.budget))}</td>
              <td class="spent">${safe(money(report.spent))}</td>
              <td class="balance">${safe(money(report.balance))}</td>
              <td>
                <span style="color:${getStatusColor(
                  report.percentage
                )};font-weight:bold">
                  ${safe(report.status)}
                </span>
                <br />
                <small>${report.percentage.toFixed(1)}%</small>
              </td>
            </tr>
          `
        )
        .join("");

      container = document.createElement("div");
      container.style.width = "100%";
      container.style.padding = "30px";
      container.style.background = "#ffffff";
      container.style.color = "#1e293b";
      container.style.fontFamily = "Arial, sans-serif";

      container.innerHTML = `
        <style>
          * { box-sizing: border-box; }
          .pdf-header { text-align: center; border-bottom: 3px solid #166534; padding-bottom: 18px; margin-bottom: 25px; }
          .pdf-header h1 { font-size: 23px; color: #166534; margin: 0 0 8px; }
          .pdf-header h2 { font-size: 17px; color: #334155; margin: 8px 0; }
          .pdf-header p { font-size: 12px; color: #64748b; margin: 5px 0; }
          .summary { display: flex; gap: 12px; margin: 20px 0; }
          .summary-card { flex: 1; border: 1px solid #cbd5e1; border-radius: 8px; padding: 13px; }
          .summary-card p { font-size: 10px; color: #64748b; margin: 0 0 8px; text-transform: uppercase; font-weight: bold; }
          .summary-card h3 { font-size: 14px; margin: 0; }
          .green { color: #047857; }
          .red { color: #b91c1c; }
          .blue { color: #1d4ed8; }
          .progress-section { margin: 20px 0; border: 1px solid #cbd5e1; padding: 13px; border-radius: 8px; }
          .progress-track { width: 100%; height: 12px; background: #e2e8f0; border-radius: 10px; overflow: hidden; margin-top: 10px; }
          .progress-fill { height: 12px; background: #166534; border-radius: 10px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 10px; }
          th { background: #166534; color: white; padding: 11px 7px; text-align: left; }
          td { border: 1px solid #cbd5e1; padding: 10px 7px; }
          td:first-child { text-align: center; }
          td:nth-child(3), td:nth-child(4), td:nth-child(5) { text-align: right; white-space: nowrap; }
          .department { font-weight: bold; }
          .spent { color: #b91c1c; }
          .balance { font-weight: bold; }
          tfoot td { background: #f1f5f9; font-weight: bold; }
          .pdf-footer { margin-top: 35px; padding-top: 15px; border-top: 1px solid #cbd5e1; text-align: center; color: #64748b; font-size: 10px; }
        </style>

        <div class="pdf-header">
          <h1>RIPOTI YA UFUATILIAJI WA BAJETI</h1>
          <h2>${safe(church?.name || "")}</h2>
          <p>Mwaka wa Bajeti: ${safe(year)}</p>
        </div>

        <div class="summary">
          <div class="summary-card">
            <p>Jumla ya Bajeti</p>
            <h3 class="blue">${safe(money(totalBudget))}</h3>
          </div>
          <div class="summary-card">
            <p>Jumla ya Matumizi</p>
            <h3 class="red">${safe(money(totalSpent))}</h3>
          </div>
          <div class="summary-card">
            <p>Salio la Bajeti</p>
            <h3 class="green">${safe(money(totalBalance))}</h3>
          </div>
        </div>

        <div class="progress-section">
          <strong>Matumizi ya Bajeti kwa Ujumla</strong>
          <p style="font-size:12px;color:#64748b;margin:8px 0">
            ${overallPercentage.toFixed(1)}% ya bajeti imetumika
          </p>
          <div class="progress-track">
            <div class="progress-fill" style="width:${Math.min(
              overallPercentage,
              100
            )}%"></div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Na.</th>
              <th>Idara</th>
              <th>Bajeti</th>
              <th>Matumizi</th>
              <th>Salio</th>
              <th>Hali</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
          <tfoot>
            <tr>
              <td colspan="2">JUMLA</td>
              <td>${safe(money(totalBudget))}</td>
              <td>${safe(money(totalSpent))}</td>
              <td>${safe(money(totalBalance))}</td>
              <td>${overallPercentage.toFixed(1)}%</td>
            </tr>
          </tfoot>
        </table>

        <div class="pdf-footer">
          <p>Ripoti imetengenezwa kupitia mfumo wa usimamizi wa fedha za kanisa.</p>
          <p>${safe(church?.name || "")} | ${safe(year)}</p>
        </div>
      `;

      document.body.appendChild(container);

      const options: Record<string, unknown> = {
        margin: [10, 8, 10, 8],
        filename: `ufuatiliaji-bajeti-${year}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
        },
        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "landscape",
        },
        pagebreak: { mode: ["avoid-all", "css", "legacy"] },
      };

      await html2pdf().set(options as never).from(container).save();
    } catch (error) {
      console.error("Budget PDF download error:", error);
      alert(
        "Imeshindikana kupakua ripoti ya bajeti. Tafadhali jaribu tena."
      );
    } finally {
      if (container && container.parentNode) {
        container.parentNode.removeChild(container);
      }
      setDownloading(false);
    }
  };

  // ------------------------------------------------------------
  // loading
  // ------------------------------------------------------------
  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia ufuatiliaji...
      </div>
    );
  }

  // ------------------------------------------------------------
  // render
  // ------------------------------------------------------------
  return (
    <div className="space-y-5">
      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="page-title">Ufuatiliaji wa Bajeti - {year}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {church?.name || "Kanisa"}
          </p>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
            <FiCalendar size={12} />
            Jumla ya idara:{" "}
            <span className="font-semibold text-slate-800">
              {reports.length}
            </span>
          </p>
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

          <button
            type="button"
            onClick={downloadPdf}
            disabled={downloading || reports.length === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-sm shadow-sm transition-colors"
          >
            {downloading ? (
              <>
                <FiClock size={16} className="animate-spin" />
                Inapakua...
              </>
            ) : (
              <>
                <FiDownload size={16} />
                Pakua Ripoti PDF
              </>
            )}
          </button>
        </div>
      </div>

      {/* ERROR */}
      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1">
            <FiDollarSign size={12} /> Jumla ya Bajeti
          </p>
          <p className="text-xl font-bold text-brand-700 mt-2">
            {money(totalBudget)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1">
            <FiTrendingUp size={12} /> Jumla ya Matumizi
          </p>
          <p className="text-xl font-bold text-red-700 mt-2">
            {money(totalSpent)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1">
            <FiFileText size={12} /> Salio la Bajeti
          </p>
          <p
            className={`text-xl font-bold mt-2 ${
              totalBalance < 0 ? "text-red-700" : "text-emerald-700"
            }`}
          >
            {money(totalBalance)}
          </p>
        </div>
      </div>

      {/* OVERALL PROGRESS */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="font-semibold text-slate-800">
              Matumizi ya Bajeti kwa Ujumla
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Asilimia ya bajeti iliyotumika
            </p>
          </div>
          <span
            className={`font-bold text-sm ${
              overallPercentage > 100
                ? "text-red-700"
                : overallPercentage >= 80
                ? "text-amber-600"
                : "text-emerald-700"
            }`}
          >
            {overallPercentage.toFixed(1)}%
          </span>
        </div>

        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              overallPercentage > 100
                ? "bg-red-600"
                : overallPercentage >= 80
                ? "bg-amber-500"
                : "bg-emerald-600"
            }`}
            style={{ width: `${Math.min(overallPercentage, 100)}%` }}
          />
        </div>

        {totalBudget === 0 && (
          <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
            <FiAlertCircle size={12} />
            Hakuna bajeti iliyowekwa kwa mwaka huu.
          </p>
        )}
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">
            Orodha ya Ufuatiliaji wa Bajeti
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Muhtasari wa bajeti, matumizi, salio na hali ya kila idara.
          </p>
        </div>

        {reports.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            <FiInbox size={40} className="mx-auto mb-2 text-slate-300" />
            <p className="text-sm">
              Hakuna taarifa za bajeti zilizopatikana.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[900px]">
              <thead className="bg-brand-50 text-left">
                <tr>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                    Na.
                  </th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                    Idara
                  </th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                    Bajeti
                  </th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                    Matumizi
                  </th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                    Salio
                  </th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                    Hali
                  </th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">
                    Vitendo
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {reports.map((report, index) => (
                  <tr
                    key={report.id}
                    className="hover:bg-brand-50/50 transition-colors"
                  >
                    <td className="p-3 text-slate-500">{index + 1}</td>
                    <td className="p-3 font-medium text-slate-800">
                      {report.name}
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      {money(report.budget)}
                    </td>
                    <td className="p-3 text-right text-red-700 whitespace-nowrap">
                      {money(report.spent)}
                    </td>
                    <td
                      className={`p-3 text-right font-semibold whitespace-nowrap ${
                        report.balance < 0
                          ? "text-red-700"
                          : "text-emerald-700"
                      }`}
                    >
                      {money(report.balance)}
                    </td>
                    <td className="p-3">
                      <div className="space-y-1">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold ${
                            report.percentage > 100
                              ? "bg-red-100 text-red-700"
                              : report.percentage >= 80
                              ? "bg-amber-100 text-amber-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          <FiCheckCircle size={11} />
                          {report.status}
                        </span>
                        <p className="text-xs text-slate-500">
                          {report.percentage.toFixed(1)}%
                        </p>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(report)}
                          disabled={!budget}
                          title="Hariri kiasi"
                          className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-brand-50 hover:text-brand-700 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <FiEdit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDelete(report)}
                          disabled={!budget}
                          title="Futa"
                          className="p-1.5 rounded-md border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <FiTrash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>

              <tfoot className="bg-slate-50 border-t-2 border-slate-200">
                <tr>
                  <td colSpan={2} className="p-3 font-bold text-slate-800">
                    JUMLA
                  </td>
                  <td className="p-3 text-right font-bold text-brand-700 whitespace-nowrap">
                    {money(totalBudget)}
                  </td>
                  <td className="p-3 text-right font-bold text-red-700 whitespace-nowrap">
                    {money(totalSpent)}
                  </td>
                  <td
                    className={`p-3 text-right font-bold whitespace-nowrap ${
                      totalBalance < 0 ? "text-red-700" : "text-emerald-700"
                    }`}
                  >
                    {money(totalBalance)}
                  </td>
                  <td className="p-3 font-bold text-slate-800">
                    {overallPercentage.toFixed(1)}%
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* EDIT MODAL */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeEdit}
        >
          <div
            className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
                  <FiEdit2 size={16} />
                </div>
                <h3 className="font-semibold text-slate-800">
                  Hariri Bajeti ya Idara
                </h3>
              </div>
              <button
                onClick={closeEdit}
                disabled={saving}
                className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-50"
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div>
                <div className="text-xs text-slate-500">Idara</div>
                <div className="font-medium text-slate-800">
                  {editTarget.name}
                </div>
              </div>

              <label className="block">
                <span className="text-xs text-slate-500">
                  Kiasi cha Bajeti (TZS)
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="input mt-1"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  autoFocus
                />
              </label>

              <p className="text-[11px] text-slate-500">
                Kumbuka: Matumizi ya sasa ni{" "}
                <span className="font-semibold">
                  {money(editTarget.spent)}
                </span>
                .
              </p>
            </div>

            <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-100">
              <button
                type="button"
                className="btn inline-flex items-center gap-1"
                onClick={closeEdit}
                disabled={saving}
              >
                <FiX size={14} />
                Ghairi
              </button>
              <button
                type="button"
                className="btn-primary inline-flex items-center gap-1 disabled:opacity-50"
                onClick={saveEdit}
                disabled={saving}
              >
                {saving ? (
                  <>
                    <FiLoader className="animate-spin" size={14} />
                    Inahifadhi...
                  </>
                ) : (
                  <>
                    <FiSave size={14} />
                    Hifadhi
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM MODAL */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeDelete}
        >
          <div
            className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-red-100 text-red-700 flex items-center justify-center">
                  <FiTrash2 size={16} />
                </div>
                <h3 className="font-semibold text-slate-800">
                  Futa Bajeti
                </h3>
              </div>
              <button
                onClick={closeDelete}
                disabled={deleting}
                className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-50"
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-sm text-slate-600">
                Una uhakika unataka kufuta bajeti ya mwaka{" "}
                <span className="font-semibold">{year}</span>? Kitendo hiki
                hakiwezi kurejeshwa.
              </p>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700">
                <div className="flex items-start gap-2">
                  <FiAlertCircle size={14} className="mt-0.5 shrink-0" />
                  <div>
                    Idara iliyochaguliwa:{" "}
                    <span className="font-semibold">
                      {deleteTarget.name}
                    </span>
                    . Kufuta kutafuta bajeti yote ya mwaka huu wa kanisa.
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-100">
              <button
                type="button"
                className="btn inline-flex items-center gap-1"
                onClick={closeDelete}
                disabled={deleting}
              >
                <FiX size={14} />
                Ghairi
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? (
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
      )}
    </div>
  );
}