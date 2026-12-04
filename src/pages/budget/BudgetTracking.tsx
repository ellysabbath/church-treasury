
import { useState } from "react";
import html2pdf from "html2pdf.js";

import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { ACCOUNTS } from "../../lib/accounts";
import { budgetStatus } from "../../lib/compute";
import { money } from "../../lib/format";

import type { Budget, Expense } from "../../types";

type BudgetReport = {
  id: string;
  name: string;
  budget: number;
  spent: number;
  balance: number;
  status: string;
  percentage: number;
};

export default function BudgetTracking() {
  const [church] = useActiveChurch();

  const [budgets] = useStore<Budget>("budgets", {});
  const [allExpenses] = useStore<Expense[]>("expenses", []);

  const [downloading, setDownloading] = useState(false);

  const year = String(new Date().getFullYear());

  const b = budgets[year] ?? {};

  // FILTER EXPENSES BY ACTIVE CHURCH AND YEAR
  const expenses = allExpenses.filter(
    (expense) =>
      expense.churchId === church.id &&
      expense.date.startsWith(year)
  );

  // GENERATE BUDGET REPORTS
  const reports: BudgetReport[] = ACCOUNTS
    .filter((account) => !account.isAutoSadaka)
    .map((account) => {
      const spent = expenses
        .filter((expense) => expense.departmentId === account.id)
        .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);

      const budget = Number(b[account.id] ?? 0);

      const status = budgetStatus(spent, budget);

      return {
        id: account.id,
        name: account.name,
        budget,
        spent,
        balance: budget - spent,
        status: status.label,
        percentage: Number(status.pct) || 0,
      };
    });

  // TOTALS
  const totalBudget = reports.reduce(
    (sum, report) => sum + report.budget,
    0
  );

  const totalSpent = reports.reduce(
    (sum, report) => sum + report.spent,
    0
  );

  const totalBalance = reports.reduce(
    (sum, report) => sum + report.balance,
    0
  );

  const overallPercentage =
    totalBudget > 0
      ? (totalSpent / totalBudget) * 100
      : 0;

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

  // GET STATUS COLOR
  const getStatusColor = (percentage: number) => {
    if (percentage > 100) return "#b91c1c";
    if (percentage >= 80) return "#d97706";
    return "#047857";
  };

  // DOWNLOAD PDF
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
                <span style="color:${getStatusColor(report.percentage)};font-weight:bold">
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
            color: #334155;
            margin: 8px 0;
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
            padding: 13px;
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

          .progress-section {
            margin: 20px 0;
            border: 1px solid #cbd5e1;
            padding: 13px;
            border-radius: 8px;
          }

          .progress-track {
            width: 100%;
            height: 12px;
            background: #e2e8f0;
            border-radius: 10px;
            overflow: hidden;
            margin-top: 10px;
          }

          .progress-fill {
            height: 12px;
            background: #166534;
            border-radius: 10px;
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

          td:nth-child(3),
          td:nth-child(4),
          td:nth-child(5) {
            text-align: right;
            white-space: nowrap;
          }

          .department {
            font-weight: bold;
          }

          .spent {
            color: #b91c1c;
          }

          .balance {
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
          <h1>RIPOTI YA UFUATILIAJI WA BAJETI</h1>
          <h2>${safe(church.name)}</h2>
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
            <div
              class="progress-fill"
              style="width:${Math.min(overallPercentage, 100)}%"
            ></div>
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

          <tbody>
            ${tableRows}
          </tbody>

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
          <p>${safe(church.name)} | ${safe(year)}</p>
        </div>
      `;

      document.body.appendChild(container);

      const options = {
        margin: [10, 8, 10, 8] as [number, number, number, number],

        filename: `ufuatiliaji-bajeti-${year}.pdf`,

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
      console.error("Budget PDF download error:", error);

      alert("Imeshindikana kupakua ripoti ya bajeti. Tafadhali jaribu tena.");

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
            Ufuatiliaji wa Bajeti — {year}
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            {church.name}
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
          onClick={downloadPdf}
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
              Pakua Ripoti PDF
            </>
          )}
        </button>

      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Jumla ya Bajeti
          </p>

          <p className="text-xl font-bold text-brand-700 mt-2">
            {money(totalBudget)}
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
            Salio la Bajeti
          </p>

          <p className={`text-xl font-bold mt-2 ${
            totalBalance < 0 ? "text-red-700" : "text-emerald-700"
          }`}>
            {money(totalBalance)}
          </p>
        </div>

      </div>

      {/* OVERALL BUDGET PROGRESS */}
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

          <span className={`font-bold text-sm ${
            overallPercentage > 100
              ? "text-red-700"
              : overallPercentage >= 80
                ? "text-amber-600"
                : "text-emerald-700"
          }`}>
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
            style={{
              width: `${Math.min(overallPercentage, 100)}%`,
            }}
          />
        </div>

        {totalBudget === 0 && (
          <p className="text-xs text-amber-600 mt-2">
            Hakuna bajeti iliyowekwa kwa mwaka huu.
          </p>
        )}

      </div>

      {/* BUDGET TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">

        <div className="p-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">
            Orodha ya Ufuatiliaji wa Bajeti
          </h2>

          <p className="text-xs text-slate-500 mt-1">
            Muhtasari wa bajeti, matumizi, salio na hali ya kila idara.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[800px]">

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

                  <td className="p-3 text-right whitespace-nowrap">
                    {money(report.budget)}
                  </td>

                  <td className="p-3 text-right text-red-700 whitespace-nowrap">
                    {money(report.spent)}
                  </td>

                  <td className={`p-3 text-right font-semibold whitespace-nowrap ${
                    report.balance < 0
                      ? "text-red-700"
                      : "text-emerald-700"
                  }`}>
                    {money(report.balance)}
                  </td>

                  <td className="p-3">
                    <div className="space-y-1">

                      <span className={`inline-flex px-2 py-1 rounded-md text-xs font-semibold ${
                        report.percentage > 100
                          ? "bg-red-100 text-red-700"
                          : report.percentage >= 80
                            ? "bg-amber-100 text-amber-700"
                            : "bg-emerald-100 text-emerald-700"
                      }`}>
                        {report.status}
                      </span>

                      <p className="text-xs text-slate-500">
                        {report.percentage.toFixed(1)}%
                      </p>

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
                    Hakuna taarifa za bajeti zilizopatikana.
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

                  <td className="p-3 text-right font-bold text-brand-700 whitespace-nowrap">
                    {money(totalBudget)}
                  </td>

                  <td className="p-3 text-right font-bold text-red-700 whitespace-nowrap">
                    {money(totalSpent)}
                  </td>

                  <td className={`p-3 text-right font-bold whitespace-nowrap ${
                    totalBalance < 0
                      ? "text-red-700"
                      : "text-emerald-700"
                  }`}>
                    {money(totalBalance)}
                  </td>

                  <td className="p-3 font-bold text-slate-800">
                    {overallPercentage.toFixed(1)}%
                  </td>

                </tr>
              </tfoot>
            )}

          </table>
        </div>
      </div>

    </div>
  );
}
