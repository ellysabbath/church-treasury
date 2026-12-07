import { useEffect, useMemo, useState } from "react";
import html2pdf from "html2pdf.js";
import {
  FiBriefcase, FiDownload, FiEye, FiX, FiRefreshCw,
  FiLoader, FiAlertCircle, FiInfo, FiInbox, FiFileText,
  FiTrendingUp, FiTrendingDown, FiDollarSign,
} from "react-icons/fi";
import { api } from "../../lib/api";
import { money, currentMonth } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Church = {
  id: string;
  name: string;
  code: string;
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
  sadaka_total: string | number;
  dept_incomes?: { department: string; amount: string | number }[];
};

type Expense = {
  id: string;
  church: string;
  month: string;
  department: string;
  amount: string | number;
};

type Transfer = {
  id: string;
  church: string;
  from_dept: string;
  to_dept: string;
  amount: string | number;
};

type DepartmentReport = {
  id: string;
  name: string;
  income: number;
  spent: number;
  closing: number;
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
      console.warn(`[DepartmentReports] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function DepartmentReports() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );

  const [selectedReport, setSelectedReport] = useState<DepartmentReport | null>(null);
  const [downloading, setDownloading] = useState(false);

  const m = currentMonth();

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

    const [c, d, e, exp, t] = await Promise.allSettled([
      safeGet<Church>("/churches/"),
      safeGet<Department>("/departments/"),
      safeGet<Entry>("/entries/", { params }),
      safeGet<Expense>("/expenses/", { params }),
      safeGet<Transfer>("/transfers/", { params: { church: activeChurchId } }),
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

    if (t.status === "fulfilled") setTransfers(t.value);
    else {
      setTransfers([]);
      warns.push("Uhamishaji haukupatikana.");
    }

    if (warns.length) setWarnings(warns);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChurchId]);

  // ============================================================
  // COMPUTE
  // ============================================================
  const activeChurch = useMemo(
    () => churches.find((c) => c.id === activeChurchId) || churches[0],
    [churches, activeChurchId]
  );

  const reports: DepartmentReport[] = useMemo(() => {
    return departments.map((d) => {
      let income = 0;
      for (const e of entries) {
        if (d.is_auto_sadaka) {
          income += Number(e.sadaka_total) * 0.5;
        }
        const din = e.dept_incomes?.find((x) => x.department === d.id);
        if (din) income += Number(din.amount);
      }

      const spent = expenses
        .filter((x) => x.department === d.id)
        .reduce((s, x) => s + Number(x.amount), 0);

      const transferIn = transfers
        .filter((x) => x.to_dept === d.id)
        .reduce((s, x) => s + Number(x.amount), 0);
      const transferOut = transfers
        .filter((x) => x.from_dept === d.id)
        .reduce((s, x) => s + Number(x.amount), 0);

      const netIncome = income + transferIn - transferOut;

      return {
        id: d.id,
        name: d.name,
        income: netIncome,
        spent,
        closing: netIncome - spent,
      };
    });
  }, [departments, entries, expenses, transfers]);

  const totalIncome = reports.reduce((s, r) => s + r.income, 0);
  const totalSpent = reports.reduce((s, r) => s + r.spent, 0);
  const totalClosing = reports.reduce((s, r) => s + r.closing, 0);

  // ============================================================
  // PDF
  // ============================================================
  const safe = (value: unknown) =>
    String(value ?? "").replace(/[&<>"']/g, (c) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      };
      return entities[c];
    });

  const downloadPdf = async (singleReport?: DepartmentReport) => {
    if (downloading) return;
    setDownloading(true);

    let container: HTMLDivElement | null = null;

    try {
      const data = singleReport ? [singleReport] : reports;
      if (data.length === 0) {
        alert("Hakuna taarifa za kupakua.");
        return;
      }

      const pdfIncome = data.reduce((s, r) => s + r.income, 0);
      const pdfSpent = data.reduce((s, r) => s + r.spent, 0);
      const pdfClosing = data.reduce((s, r) => s + r.closing, 0);

      const reportTitle = singleReport
        ? `Ripoti ya Idara: ${safe(singleReport.name)}`
        : "Ripoti za Idara Zote";

      const tableRows = data
        .map(
          (r, i) => `
            <tr>
              <td>${i + 1}</td>
              <td class="department">${safe(r.name)}</td>
              <td class="income">${safe(money(r.income))}</td>
              <td class="spent">${safe(money(r.spent))}</td>
              <td class="closing">${safe(money(r.closing))}</td>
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
          .pdf-header h2 { font-size: 17px; margin: 8px 0; color: #334155; }
          .pdf-header p { font-size: 12px; color: #64748b; margin: 5px 0; }
          .summary { display: flex; gap: 12px; margin: 20px 0; }
          .summary-card { flex: 1; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; }
          .summary-card p { font-size: 10px; color: #64748b; margin: 0 0 8px; text-transform: uppercase; font-weight: bold; }
          .summary-card h3 { font-size: 14px; margin: 0; }
          .green { color: #047857; }
          .red { color: #b91c1c; }
          .blue { color: #1d4ed8; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 10px; }
          th { background: #166534; color: white; padding: 11px 7px; text-align: left; }
          td { border: 1px solid #cbd5e1; padding: 10px 7px; }
          td:first-child { text-align: center; }
          td:not(:first-child):not(:nth-child(2)) { text-align: right; }
          .department { font-weight: bold; }
          .income { color: #047857; }
          .spent { color: #b91c1c; }
          .closing { font-weight: bold; }
          tfoot td { background: #f1f5f9; font-weight: bold; }
          .pdf-footer { margin-top: 35px; padding-top: 15px; border-top: 1px solid #cbd5e1; text-align: center; color: #64748b; font-size: 10px; }
        </style>

        <div class="pdf-header">
          <h1>RIPOTI YA FEDHA ZA IDARA</h1>
          <h2>${safe(activeChurch?.name || "Kanisa")}</h2>
          <p>${reportTitle}</p>
          <p>Kipindi: ${safe(m)}</p>
        </div>

        <div class="summary">
          <div class="summary-card"><p>Jumla ya Mapato</p><h3 class="green">${safe(money(pdfIncome))}</h3></div>
          <div class="summary-card"><p>Jumla ya Matumizi</p><h3 class="red">${safe(money(pdfSpent))}</h3></div>
          <div class="summary-card"><p>Jumla ya Salio</p><h3 class="blue">${safe(money(pdfClosing))}</h3></div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Na.</th>
              <th>Idara</th>
              <th>Mapato</th>
              <th>Matumizi</th>
              <th>Salio</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
          <tfoot>
            <tr>
              <td colspan="2">JUMLA</td>
              <td>${safe(money(pdfIncome))}</td>
              <td>${safe(money(pdfSpent))}</td>
              <td>${safe(money(pdfClosing))}</td>
            </tr>
          </tfoot>
        </table>

        <div class="pdf-footer">
          <p>Ripoti imetengenezwa kupitia mfumo wa usimamizi wa fedha za kanisa.</p>
          <p>${safe(activeChurch?.name || "Kanisa")} | ${safe(m)}</p>
        </div>
      `;

      document.body.appendChild(container);

      const fileName = singleReport
        ? `ripoti-${singleReport.name}-${m}.pdf`
        : `ripoti-idara-zote-${m}.pdf`;

      const options = {
        margin: [10, 8, 10, 8] as [number, number, number, number],
        filename: fileName.replace(/[\\/:*?"<>|]/g, "-"),
        image: { type: "jpeg" as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
        jsPDF: {
          unit: "mm" as const,
          format: "a4" as const,
          orientation: "landscape" as const,
        },
        pagebreak: { mode: ["avoid-all", "css", "legacy"] },
      };

      await html2pdf().set(options).from(container).save();
    } catch (error) {
      console.error("PDF download error:", error);
      alert("Imeshindikana kupakua PDF. Tafadhali jaribu tena.");
    } finally {
      if (container && container.parentNode) {
        container.parentNode.removeChild(container);
      }
      setDownloading(false);
    }
  };

  // ============================================================
  // LOADING
  // ============================================================
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia ripoti za idara...
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiBriefcase size={22} />
          </div>
          <div>
            <h1 className="page-title mb-0">Ripoti za Idara</h1>
            <p className="text-sm text-slate-500">
              {activeChurch?.name || "Kanisa"} — {m}
            </p>
            <p className="text-xs text-slate-500">
              Jumla ya idara:{" "}
              <span className="font-semibold text-slate-800">{reports.length}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs"
          >
            <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => downloadPdf()}
            disabled={downloading || reports.length === 0}
            className="btn-primary inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {downloading ? (
              <>
                <FiLoader className="animate-spin" size={14} /> Inapakua...
              </>
            ) : (
              <>
                <FiDownload size={14} /> Pakua Ripoti Zote PDF
              </>
            )}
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1">
            <FiTrendingUp size={14} className="text-emerald-600" /> Jumla ya Mapato
          </p>
          <p className="text-xl font-bold text-emerald-700 mt-2">{money(totalIncome)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1">
            <FiTrendingDown size={14} className="text-red-600" /> Jumla ya Matumizi
          </p>
          <p className="text-xl font-bold text-red-700 mt-2">{money(totalSpent)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1">
            <FiDollarSign size={14} className="text-brand-600" /> Jumla ya Salio
          </p>
          <p className="text-xl font-bold text-brand-700 mt-2">{money(totalClosing)}</p>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">Orodha ya Ripoti za Idara</h2>
          <p className="text-xs text-slate-500 mt-1">
            Bonyeza Angalia kuona taarifa au PDF kupakua ripoti ya idara.
          </p>
        </div>

        {reports.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            <FiInbox size={40} className="mx-auto mb-2 text-slate-300" />
            <p className="text-sm">Hakuna taarifa za idara zilizopatikana.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[850px]">
              <thead className="bg-brand-50 text-left">
                <tr>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Na.</th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Idara</th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Mapato</th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Matumizi</th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Salio</th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Vitendo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map((r, index) => (
                  <tr key={r.id} className="hover:bg-brand-50/50 transition-colors">
                    <td className="p-3 text-slate-500">{index + 1}</td>
                    <td className="p-3 font-medium text-slate-800">{r.name}</td>
                    <td className="p-3 text-right text-emerald-700 whitespace-nowrap">{money(r.income)}</td>
                    <td className="p-3 text-right text-red-700 whitespace-nowrap">{money(r.spent)}</td>
                    <td className="p-3 text-right font-semibold text-slate-800 whitespace-nowrap">{money(r.closing)}</td>
                    <td className="p-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedReport(r)}
                          className="btn inline-flex items-center gap-1 text-xs"
                        >
                          <FiEye size={12} /> Angalia
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadPdf(r)}
                          disabled={downloading}
                          className="btn-danger inline-flex items-center gap-1 text-xs"
                        >
                          <FiFileText size={12} /> PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-brand-50 border-t-2 border-slate-200">
                <tr>
                  <td colSpan={2} className="p-3 font-bold text-slate-800">JUMLA</td>
                  <td className="p-3 text-right font-bold text-emerald-700 whitespace-nowrap">{money(totalIncome)}</td>
                  <td className="p-3 text-right font-bold text-red-700 whitespace-nowrap">{money(totalSpent)}</td>
                  <td className="p-3 text-right font-bold text-slate-900 whitespace-nowrap">{money(totalClosing)}</td>
                  <td className="p-3" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* MODAL */}
      {selectedReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedReport(null)}
        >
          <div
            className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-brand-700 text-white p-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Taarifa za Idara</h2>
                <p className="text-sm text-white/80 mt-1">{selectedReport.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="p-2 rounded-lg hover:bg-white/20 transition-colors"
              >
                <FiX size={20} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-xs text-slate-500 uppercase font-semibold">Kanisa</p>
                <p className="font-semibold text-slate-800 mt-1">
                  {activeChurch?.name || "Kanisa"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Kipindi</p>
                  <p className="font-semibold text-slate-800 mt-1">{m}</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Idara</p>
                  <p className="font-semibold text-slate-800 mt-1">{selectedReport.name}</p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                <div className="p-4 flex items-center justify-between">
                  <span className="text-sm text-slate-600">Jumla ya Mapato</span>
                  <span className="font-bold text-emerald-700">{money(selectedReport.income)}</span>
                </div>
                <div className="p-4 flex items-center justify-between">
                  <span className="text-sm text-slate-600">Jumla ya Matumizi</span>
                  <span className="font-bold text-red-700">{money(selectedReport.spent)}</span>
                </div>
                <div className="p-4 flex items-center justify-between bg-brand-50">
                  <span className="text-sm font-semibold text-slate-800">Salio la Idara</span>
                  <span className="font-bold text-brand-700">{money(selectedReport.closing)}</span>
                </div>
              </div>

              <div className="text-xs text-slate-500">
                Ripoti hii inaonyesha hesabu za idara kwa kipindi cha {m}.
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row justify-end gap-2">
              <button
                type="button"
                onClick={() => downloadPdf(selectedReport)}
                disabled={downloading}
                className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
              >
                {downloading ? (
                  <><FiLoader className="animate-spin" size={14} /> Inapakua...</>
                ) : (
                  <><FiDownload size={14} /> Pakua PDF</>
                )}
              </button>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="btn"
              >
                Funga
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}