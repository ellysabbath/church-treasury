
import { useState } from "react";
import html2pdf from "html2pdf.js";

import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { ACCOUNTS } from "../../lib/accounts";
import { deptBalance } from "../../lib/compute";
import { money, currentMonth } from "../../lib/format";

import type {
  SabbathEntry,
  Expense,
  BudgetTransfer,
} from "../../types";

type DepartmentReport = {
  id: string;
  name: string;
  income: number;
  spent: number;
  closing: number;
};

export default function DepartmentReports() {
  const [church] = useActiveChurch();

  const [allEntries] = useStore<SabbathEntry[]>("entries", []);
  const [allExpenses] = useStore<Expense[]>("expenses", []);
  const [allTransfers] = useStore<BudgetTransfer[]>("transfers", []);

  const [selectedReport, setSelectedReport] =
    useState<DepartmentReport | null>(null);

  const [downloading, setDownloading] = useState(false);

  // FILTER DATA BY ACTIVE CHURCH
  const entries = allEntries.filter(
    (e) => e.churchId === church.id
  );

  const expenses = allExpenses.filter(
    (e) => e.churchId === church.id
  );

  const transfers = allTransfers.filter(
    (e) => e.churchId === church.id
  );

  const m = currentMonth();

  // GENERATE DEPARTMENT REPORTS
  const reports: DepartmentReport[] = ACCOUNTS.map((account) => {
    const balance = deptBalance(
      account,
      m,
      entries,
      expenses,
      0,
      transfers
    );

    return {
      id: account.id,
      name: account.name,
      income: Number(balance.income) || 0,
      spent: Number(balance.spent) || 0,
      closing: Number(balance.closing) || 0,
    };
  });

  // TOTAL CALCULATIONS
  const totalIncome = reports.reduce(
    (sum, report) => sum + report.income,
    0
  );

  const totalSpent = reports.reduce(
    (sum, report) => sum + report.spent,
    0
  );

  const totalClosing = reports.reduce(
    (sum, report) => sum + report.closing,
    0
  );

  // ESCAPE HTML VALUES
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

  // DOWNLOAD PDF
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

      const pdfIncome = data.reduce(
        (sum, report) => sum + report.income,
        0
      );

      const pdfSpent = data.reduce(
        (sum, report) => sum + report.spent,
        0
      );

      const pdfClosing = data.reduce(
        (sum, report) => sum + report.closing,
        0
      );

      const reportTitle = singleReport
        ? `Ripoti ya Idara: ${safe(singleReport.name)}`
        : "Ripoti za Idara Zote";

      const tableRows = data
        .map(
          (report, index) => `
            <tr>
              <td>${index + 1}</td>
              <td class="department">${safe(report.name)}</td>
              <td class="income">${safe(money(report.income))}</td>
              <td class="spent">${safe(money(report.spent))}</td>
              <td class="closing">${safe(money(report.closing))}</td>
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
          * {
            box-sizing: border-box;
          }

          .pdf-header {
            text-align: center;
            border-bottom: 3px solid #166534;
            padding-bottom: 18px;
            margin-bottom: 25px;
          }

          .pdf-header h1 {
            font-size: 23px;
            color: #166534;
            margin: 0 0 8px;
          }

          .pdf-header h2 {
            font-size: 17px;
            margin: 8px 0;
            color: #334155;
          }

          .pdf-header p {
            font-size: 12px;
            color: #64748b;
            margin: 5px 0;
          }

          .summary {
            display: flex;
            gap: 12px;
            margin: 20px 0;
          }

          .summary-card {
            flex: 1;
            border: 1px solid #cbd5e1;
            border-radius: 8px;
            padding: 12px;
          }

          .summary-card p {
            font-size: 10px;
            color: #64748b;
            margin: 0 0 8px;
            text-transform: uppercase;
            font-weight: bold;
          }

          .summary-card h3 {
            font-size: 14px;
            margin: 0;
          }

          .green {
            color: #047857;
          }

          .red {
            color: #b91c1c;
          }

          .blue {
            color: #1d4ed8;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
            font-size: 10px;
          }

          th {
            background: #166534;
            color: white;
            padding: 11px 7px;
            text-align: left;
          }

          td {
            border: 1px solid #cbd5e1;
            padding: 10px 7px;
          }

          td:first-child {
            text-align: center;
          }

          td:not(:first-child):not(:nth-child(2)) {
            text-align: right;
          }

          .department {
            font-weight: bold;
          }

          .income {
            color: #047857;
          }

          .spent {
            color: #b91c1c;
          }

          .closing {
            font-weight: bold;
          }

          tfoot td {
            background: #f1f5f9;
            font-weight: bold;
          }

          .pdf-footer {
            margin-top: 35px;
            padding-top: 15px;
            border-top: 1px solid #cbd5e1;
            text-align: center;
            color: #64748b;
            font-size: 10px;
          }
        </style>

        <div class="pdf-header">
          <h1>RIPOTI YA FEDHA ZA IDARA</h1>
          <h2>${safe(church.name)}</h2>
          <p>${reportTitle}</p>
          <p>Kipindi: ${safe(m)}</p>
        </div>

        <div class="summary">
          <div class="summary-card">
            <p>Jumla ya Mapato</p>
            <h3 class="green">${safe(money(pdfIncome))}</h3>
          </div>

          <div class="summary-card">
            <p>Jumla ya Matumizi</p>
            <h3 class="red">${safe(money(pdfSpent))}</h3>
          </div>

          <div class="summary-card">
            <p>Jumla ya Salio</p>
            <h3 class="blue">${safe(money(pdfClosing))}</h3>
          </div>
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

          <tbody>
            ${tableRows}
          </tbody>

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
          <p>${safe(church.name)} | ${safe(m)}</p>
        </div>
      `;

      document.body.appendChild(container);

      const fileName = singleReport
        ? `ripoti-${singleReport.name}-${m}.pdf`
        : `ripoti-idara-zote-${m}.pdf`;

      const options = {
        margin: [10, 8, 10, 8] as [number, number, number, number],

        filename: fileName.replace(/[\\/:*?"<>|]/g, "-"),

        image: {
          type: "jpeg" as const,
          quality: 0.98,
        },

        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
        },

        jsPDF: {
          unit: "mm" as const,
          format: "a4" as const,
          orientation: "landscape" as const,
        },

        pagebreak: {
          mode: ["avoid-all", "css", "legacy"],
        },
      };

      await html2pdf()
        .set(options)
        .from(container)
        .save();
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

  return (
    <div className="space-y-5">

      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="page-title">
            Ripoti za Idara
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            {church.name} — {m}
          </p>

          <p className="text-xs text-slate-500 mt-1">
            Jumla ya idara:{" "}
            <span className="font-semibold text-slate-800">
              {reports.length}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => downloadPdf()}
          disabled={downloading || reports.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-sm shadow-sm transition-colors"
        >
          {downloading ? (
            <>
              <span className="animate-spin">⏳</span>
              Inapakua...
            </>
          ) : (
            <>
              <span>📄</span>
              Pakua Ripoti Zote PDF
            </>
          )}
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Jumla ya Mapato
          </p>

          <p className="text-xl font-bold text-emerald-700 mt-2">
            {money(totalIncome)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Jumla ya Matumizi
          </p>

          <p className="text-xl font-bold text-red-700 mt-2">
            {money(totalSpent)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Jumla ya Salio
          </p>

          <p className="text-xl font-bold text-brand-700 mt-2">
            {money(totalClosing)}
          </p>
        </div>

      </div>

      {/* DEPARTMENT TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">

        <div className="p-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">
            Orodha ya Ripoti za Idara
          </h2>

          <p className="text-xs text-slate-500 mt-1">
            Bonyeza Angalia kuona taarifa au PDF kupakua ripoti ya idara.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[850px]">

            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Na.
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Idara
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                  Mapato
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                  Matumizi
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                  Salio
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
                  <td className="p-3 text-slate-500">
                    {index + 1}
                  </td>

                  <td className="p-3 font-medium text-slate-800">
                    {report.name}
                  </td>

                  <td className="p-3 text-right text-emerald-700 whitespace-nowrap">
                    {money(report.income)}
                  </td>

                  <td className="p-3 text-right text-red-700 whitespace-nowrap">
                    {money(report.spent)}
                  </td>

                  <td className="p-3 text-right font-semibold text-slate-800 whitespace-nowrap">
                    {money(report.closing)}
                  </td>

                  <td className="p-3 text-center">
                    <div className="flex items-center justify-center gap-2">

                      <button
                        type="button"
                        onClick={() => setSelectedReport(report)}
                        className="inline-flex items-center justify-center px-3 py-2 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 font-medium text-xs transition-colors"
                      >
                        Angalia
                      </button>

                      <button
                        type="button"
                        onClick={() => downloadPdf(report)}
                        disabled={downloading}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-50 font-medium text-xs transition-colors"
                      >
                        📄 PDF
                      </button>

                    </div>
                  </td>
                </tr>
              ))}

              {reports.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="p-8 text-center text-slate-500"
                  >
                    Hakuna taarifa za idara zilizopatikana.
                  </td>
                </tr>
              )}

            </tbody>

            {reports.length > 0 && (
              <tfoot className="bg-slate-50 border-t-2 border-slate-200">
                <tr>
                  <td
                    colSpan={2}
                    className="p-3 font-bold text-slate-800"
                  >
                    JUMLA
                  </td>

                  <td className="p-3 text-right font-bold text-emerald-700 whitespace-nowrap">
                    {money(totalIncome)}
                  </td>

                  <td className="p-3 text-right font-bold text-red-700 whitespace-nowrap">
                    {money(totalSpent)}
                  </td>

                  <td className="p-3 text-right font-bold text-slate-900 whitespace-nowrap">
                    {money(totalClosing)}
                  </td>

                  <td className="p-3" />
                </tr>
              </tfoot>
            )}

          </table>
        </div>
      </div>

      {/* DEPARTMENT DETAILS MODAL */}
      {selectedReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedReport(null)}
        >
          <div
            className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden"
            onClick={(event) => event.stopPropagation()}
          >

            {/* MODAL HEADER */}
            <div className="bg-brand-700 text-white p-5 flex items-start justify-between gap-3">

              <div>
                <h2 className="text-lg font-bold">
                  Taarifa za Idara
                </h2>

                <p className="text-sm text-white/80 mt-1">
                  {selectedReport.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="p-2 rounded-lg hover:bg-white/20 transition-colors"
                aria-label="Funga"
              >
                <span className="text-xl leading-none">×</span>
              </button>

            </div>

            {/* MODAL BODY */}
            <div className="p-5 space-y-4">

              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-xs text-slate-500 uppercase font-semibold">
                  Kanisa
                </p>

                <p className="font-semibold text-slate-800 mt-1">
                  {church.name}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">

                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-xs text-slate-500">
                    Kipindi
                  </p>

                  <p className="font-semibold text-slate-800 mt-1">
                    {m}
                  </p>
                </div>

                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-xs text-slate-500">
                    Idara
                  </p>

                  <p className="font-semibold text-slate-800 mt-1">
                    {selectedReport.name}
                  </p>
                </div>

              </div>

              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">

                <div className="p-4 flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-600">
                    Jumla ya Mapato
                  </span>

                  <span className="font-bold text-emerald-700 text-right">
                    {money(selectedReport.income)}
                  </span>
                </div>

                <div className="p-4 flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-600">
                    Jumla ya Matumizi
                  </span>

                  <span className="font-bold text-red-700 text-right">
                    {money(selectedReport.spent)}
                  </span>
                </div>

                <div className="p-4 flex items-center justify-between gap-3 bg-brand-50">
                  <span className="text-sm font-semibold text-slate-800">
                    Salio la Idara
                  </span>

                  <span className="font-bold text-brand-700 text-right">
                    {money(selectedReport.closing)}
                  </span>
                </div>

              </div>

              <div className="text-xs text-slate-500">
                Ripoti hii inaonyesha hesabu za idara kwa kipindi cha{" "}
                {m}.
              </div>

            </div>

            {/* MODAL FOOTER */}
            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row justify-end gap-2">

              <button
                type="button"
                onClick={() => downloadPdf(selectedReport)}
                disabled={downloading}
                className="px-5 py-2.5 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 font-semibold text-sm"
              >
                {downloading ? "Inapakua..." : "📄 Pakua PDF"}
              </button>

              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="px-5 py-2.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold text-sm"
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
