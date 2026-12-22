import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  FiArrowLeft, FiDownload, FiLoader, FiAlertCircle, FiEye,
} from "react-icons/fi";
import { api } from "../../lib/api";

// ============================================================
// MAIN
// ============================================================
export default function EntryReport() {
  const { id } = useParams<{ id: string }>();

  const [html, setHtml] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfErr, setPdfErr] = useState("");

  // ---------------- LOAD HTML ----------------
  useEffect(() => {
    const load = async () => {
      if (!id) {
        setErr("Kitambulisho cha ingizo hakipo.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setErr("");

      try {
        const res = await api.get(`/entries/${id}/report/html/`, {
          responseType: "text",
        });
        setHtml(typeof res.data === "string" ? res.data : String(res.data));
      } catch (e: any) {
        setErr(
          e?.response?.data?.detail ||
            e?.message ||
            "Imeshindwa kupakia taarifa."
        );
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id]);

  // ---------------- DOWNLOAD PDF (BACKEND) ----------------
  const downloadPDF = async () => {
    if (!id) return;

    setPdfBusy(true);
    setPdfErr("");

    try {
      const res = await api.get(`/entries/${id}/report/pdf/`, {
        responseType: "blob",
      });

      // Hakikisha ni PDF kweli
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `taarifa-mhazini-${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();

      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e: any) {
      console.error("PDF download error:", e);

      // Jaribu kusoma error message kutoka blob
      let detail = "Imeshindwa kupakua PDF. Jaribu tena.";
      try {
        if (e?.response?.data instanceof Blob) {
          const text = await e.response.data.text();
          try {
            const parsed = JSON.parse(text);
            detail = parsed.detail || parsed.message || detail;
          } catch {
            detail = text || detail;
          }
        } else if (e?.response?.data?.detail) {
          detail = e.response.data.detail;
        }
      } catch {
        // ignore
      }

      setPdfErr(detail);
    } finally {
      setPdfBusy(false);
    }
  };

  // ---------------- OPEN PDF IN NEW TAB ----------------
  const openPDF = async () => {
    if (!id) return;

    setPdfBusy(true);
    setPdfErr("");

    try {
      const res = await api.get(`/entries/${id}/report/pdf/`, {
        responseType: "blob",
      });

      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      window.open(url, "_blank");

      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e: any) {
      console.error("PDF open error:", e);
      setPdfErr("Imeshindwa kufungua PDF. Jaribu tena.");
    } finally {
      setPdfBusy(false);
    }
  };

  // ---------------- LOADING ----------------
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia taarifa...
      </div>
    );
  }

  // ---------------- ERROR ----------------
  if (err) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-red-600">
        <FiAlertCircle size={40} className="mx-auto mb-2" />
        <p>{err}</p>
        <Link to="/entries" className="btn mt-4 inline-block">
          Rudi
        </Link>
      </div>
    );
  }

  // ---------------- RENDER ----------------
  return (
    <div className="space-y-4">
      {/* HEADER ACTIONS */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={`/entries/${id}`}
          className="btn inline-flex items-center gap-1 text-xs"
        >
          <FiArrowLeft size={14} /> Rudi kwenye ingizo
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openPDF}
            disabled={pdfBusy}
            className="btn inline-flex items-center gap-1 text-xs disabled:opacity-50"
          >
            <FiEye size={14} /> Fungua PDF
          </button>

          <button
            type="button"
            onClick={downloadPDF}
            disabled={pdfBusy}
            className="btn-primary inline-flex items-center gap-1 text-xs disabled:opacity-50"
          >
            {pdfBusy ? (
              <>
                <FiLoader className="animate-spin" size={14} /> Inapakua...
              </>
            ) : (
              <>
                <FiDownload size={14} /> Download PDF
              </>
            )}
          </button>
        </div>
      </div>

      {/* PDF ERROR */}
      {pdfErr && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{pdfErr}</span>
        </div>
      )}

      {/* IFRAME */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <iframe
          title="Entry Report"
          srcDoc={html}
          className="w-full"
          style={{ minHeight: "1100px", border: "none" }}
        />
      </div>
    </div>
  );
}