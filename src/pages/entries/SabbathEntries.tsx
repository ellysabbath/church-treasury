
import { useState } from "react";
import { Link } from "react-router-dom";
import html2pdf from "html2pdf.js";
import {
  FiEye,
  FiDownload,
  FiX,
  FiFileText,
  FiCheckCircle,
} from "react-icons/fi";

import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { money, dateFmt } from "../../lib/format";
import type { SabbathEntry } from "../../types";

type PDFAction = "preview" | "download";

export default function SabbathEntries() {
  const [church] = useActiveChurch();
  const [all] = useStore<SabbathEntry[]>("entries", []);

  const entries = all.filter((e) => e.churchId === church.id);

  const [selectedEntry, setSelectedEntry] =
    useState<SabbathEntry | null>(null);

  const [action, setAction] = useState<PDFAction | null>(null);
  const [processing, setProcessing] = useState(false);

  const generatePDF = async (
    entry: SabbathEntry,
    pdfAction: PDFAction
  ) => {
    const element = document.getElementById(`sabbath-pdf-${entry.id}`);

    if (!element) {
      alert("Imeshindikana kupata taarifa za PDF.");
      return;
    }

const options = {
  margin: 10,
  filename: `sabbath-entry-${entry.receiptNo || entry.id}.pdf`,
  image: {
    type: "jpeg" as const,
    quality: 0.98,
  },
  html2canvas: {
    scale: 2,
    useCORS: true,
  },
  jsPDF: {
    unit: "mm" as const,
    format: "a4" as const,
    orientation: "portrait" as const,
  },
};

    setProcessing(true);

    try {
      if (pdfAction === "download") {
        await html2pdf()
          .set(options)
          .from(element)
          .save();
      } else {
        const newTab = window.open("", "_blank");

        if (!newTab) {
          alert("Ruhusu pop-ups kwenye browser ili kufungua PDF.");
          return;
        }

        try {
          const pdfBlob = await html2pdf()
            .set(options)
            .from(element)
            .outputPdf("blob");

          const pdfUrl = URL.createObjectURL(pdfBlob);
          newTab.location.href = pdfUrl;

          setTimeout(() => URL.revokeObjectURL(pdfUrl), 60000);
        } catch (error) {
          newTab.close();
          throw error;
        }
      }

      setAction(null);
      setSelectedEntry(null);
    } catch (error) {
      console.error("PDF error:", error);
      alert("Imeshindikana kutengeneza PDF. Tafadhali jaribu tena.");
    } finally {
      setProcessing(false);
    }
  };

  const openConfirmation = (
    entry: SabbathEntry,
    pdfAction: PDFAction
  ) => {
    setSelectedEntry(entry);
    setAction(pdfAction);
  };

  const closeConfirmation = () => {
    if (processing) return;
    setSelectedEntry(null);
    setAction(null);
  };

  const confirmAction = async () => {
    if (!selectedEntry || !action || processing) return;

    await generatePDF(selectedEntry, action);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-3 flex-wrap">
        <h1 className="page-title">
          Sabbath Entries — {church.name}
        </h1>

        <Link to="/entries/new" className="btn-primary">
          + New Entry
        </Link>
      </div>

      {entries.length === 0 ? (
        <div className="card text-slate-500">
          Hakuna ingizo bado.
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Tarehe
                </th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Sabato
                </th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                  Zaka
                </th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                  Sadaka
                </th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                  SEC 50%
                </th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Risiti
                </th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">
                  Vitendo
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {entries.map((e) => (
                <tr key={e.id} className="hover:bg-brand-50/50">
                  <td className="p-3">
                    {dateFmt(e.date)}
                  </td>

                  <td className="p-3">
                    {e.sabbathNumber}
                  </td>

                  <td className="p-3 text-right">
                    {money(e.tithe)}
                  </td>

                  <td className="p-3 text-right">
                    {money(e.sadakaTotal)}
                  </td>

                  <td className="p-3 text-right">
                    {money(e.sadakaTotal * 0.5)}
                  </td>

                  <td className="p-3">
                    {e.receiptNo}
                  </td>

                  <td className="p-3">
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      <Link
                        className="btn"
                        to={`/entries/${e.id}`}
                      >
                        Fungua
                      </Link>

                      <button
                        type="button"
                        className="btn inline-flex items-center gap-1"
                        onClick={() =>
                          openConfirmation(e, "preview")
                        }
                        title="Preview PDF"
                      >
                        <FiEye size={14} />
                        Preview PDF
                      </button>

                      <button
                        type="button"
                        className="btn-primary inline-flex items-center gap-1"
                        onClick={() =>
                          openConfirmation(e, "download")
                        }
                        title="Pakua PDF"
                      >
                        <FiDownload size={14} />
                        Pakua PDF
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* PDF CONTENT - rendered offscreen for PDF generation */}
      {selectedEntry && (
        <div
          id={`sabbath-pdf-${selectedEntry.id}`}
          style={{
            position: "fixed",
            left: "-10000px",
            top: 0,
            width: "750px",
            background: "#ffffff",
            color: "#1e293b",
            padding: "45px",
            fontFamily: "Arial, sans-serif",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: "35px" }}>
            <h1 style={{ fontSize: "24px", fontWeight: "bold" }}>
              {church.name}
            </h1>

            <p style={{ fontSize: "13px", color: "#64748b" }}>
              {church.code}
            </p>

            <h2 style={{ fontSize: "19px", marginTop: "18px" }}>
              SABBATH ENTRY REPORT
            </h2>

            <p style={{ fontSize: "12px", color: "#64748b" }}>
              Financial Contribution Statement
            </p>
          </div>

          <hr style={{ border: "1px solid #cbd5e1" }} />

          <div style={{ marginTop: "25px", lineHeight: "2.5" }}>
            <PDFRow
              label="Tarehe"
              value={dateFmt(selectedEntry.date)}
            />

            <PDFRow
              label="Namba ya Sabato"
              value={String(selectedEntry.sabbathNumber)}
            />

            <PDFRow
              label="Namba ya Risiti"
              value={String(selectedEntry.receiptNo || "—")}
            />

            <PDFRow
              label="Zaka"
              value={money(selectedEntry.tithe)}
            />

            <PDFRow
              label="Sadaka"
              value={money(selectedEntry.sadakaTotal)}
            />

            <PDFRow
              label="SEC 50%"
              value={money(selectedEntry.sadakaTotal * 0.5)}
              bold
            />
          </div>

          <hr style={{ marginTop: "25px", border: "1px solid #cbd5e1" }} />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: "80px",
              textAlign: "center",
              fontSize: "12px",
            }}
          >
            <div style={{ width: "40%", borderTop: "1px solid #64748b", paddingTop: "8px" }}>
              Mweka Hazina
            </div>

            <div style={{ width: "40%", borderTop: "1px solid #64748b", paddingTop: "8px" }}>
              Mchungaji / Mzee
            </div>
          </div>

          <p
            style={{
              textAlign: "center",
              fontSize: "10px",
              color: "#94a3b8",
              marginTop: "50px",
            }}
          >
            Generated by Church Financial Management System
          </p>
        </div>
      )}

      {/* CONFIRMATION MODAL */}
      {selectedEntry && action && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="flex justify-between items-center p-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
                  {action === "preview" ? (
                    <FiEye size={19} />
                  ) : (
                    <FiDownload size={19} />
                  )}
                </div>

                <h3 className="font-semibold text-slate-800">
                  Thibitisha Kitendo
                </h3>
              </div>

              <button
                type="button"
                onClick={closeConfirmation}
                disabled={processing}
                className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-50"
              >
                <FiX size={19} />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-sm text-slate-600">
                {action === "preview"
                  ? "Unataka kufungua PDF ya ingizo hili?"
                  : "Unataka kupakua PDF ya ingizo hili?"}
              </p>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm space-y-2">
                <PDFRow
                  label="Tarehe"
                  value={dateFmt(selectedEntry.date)}
                />

                <PDFRow
                  label="Namba ya Risiti"
                  value={String(selectedEntry.receiptNo || "—")}
                />

                <PDFRow
                  label="Zaka"
                  value={money(selectedEntry.tithe)}
                />

                <PDFRow
                  label="Sadaka"
                  value={money(selectedEntry.sadakaTotal)}
                />

                <PDFRow
                  label="SEC 50%"
                  value={money(selectedEntry.sadakaTotal * 0.5)}
                  bold
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 p-4 border-t border-slate-100">
              <button
                type="button"
                className="btn"
                onClick={closeConfirmation}
                disabled={processing}
              >
                Ghairi
              </button>

              <button
                type="button"
                className="btn-primary inline-flex items-center gap-2"
                onClick={confirmAction}
                disabled={processing}
              >
                {processing ? (
                  "Inatayarisha..."
                ) : (
                  <>
                    <FiCheckCircle size={15} />
                    {action === "preview" ? "Fungua PDF" : "Pakua PDF"}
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

function PDFRow({
  label,
  value,
  bold = false,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: "20px",
        marginBottom: "8px",
        fontSize: "14px",
      }}
    >
      <span style={{ color: "#64748b" }}>{label}</span>

      <span
        style={{
          fontWeight: bold ? "bold" : "500",
          textAlign: "right",
        }}
      >
        {value}
      </span>
    </div>
  );
}
