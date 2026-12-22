import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiPrinter,
  FiLoader,
  FiAlertCircle,
  FiArrowLeft,
  FiRefreshCw,
  FiFileText,
} from "react-icons/fi";
import { api } from "../lib/api";

// ============================================================
// TYPES
// ============================================================
type Entry = {
  id: string;
  church: string;
  date?: string;
  month: string;
  sabbath_number?: number;
};

// ============================================================
// HELPERS
// ============================================================
function extractList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (
    typeof data === "object" &&
    data !== null &&
    "results" in data &&
    Array.isArray((data as any).results)
  ) {
    return (data as any).results as T[];
  }
  return [];
}

// ============================================================
// MAIN
// ============================================================
export default function PrintStatement() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [html, setHtml] = useState("");
  const [loading, setLoading] = useState(true);
  const [htmlLoading, setHtmlLoading] = useState(false);
  const [err, setErr] = useState("");

  // ==========================================================
  // LOAD ENTRIES (kutoka API)
  // ==========================================================
  const loadEntries = async () => {
    setLoading(true);
    setErr("");

    try {
      const res = await api.get("/entries/");
      const list = extractList<Entry>(res.data);

      // Chukua entries za mwezi wa sasa
      const month = new Date().toISOString().slice(0, 7);
      const monthEntries = list.filter((e) => e.month === month);

      setEntries(monthEntries);

      // Chagua entry ya kwanza kama haipo
      if (monthEntries.length > 0 && !selectedId) {
        setSelectedId(monthEntries[0].id);
      }
    } catch (e: any) {
      console.error("[PrintStatement] load entries error:", e);
      setEntries([]);
      setErr(
        e?.response?.data?.detail ||
          e?.message ||
          "Imeshindwa kupakia maingizo."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEntries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ==========================================================
  // LOAD HTML YA ENTRY (kama EntryReport)
  // ==========================================================
  const loadHtml = async (entryId: string) => {
    if (!entryId) {
      setHtml("");
      return;
    }

    setHtmlLoading(true);
    setErr("");

    try {
      const res = await api.get(`/entries/${entryId}/report/html/`, {
        responseType: "text",
      });
      setHtml(typeof res.data === "string" ? res.data : String(res.data));
    } catch (e: any) {
      console.error("[PrintStatement] load html error:", e);
      setHtml("");
      setErr(
        e?.response?.data?.detail ||
          e?.message ||
          "Imeshindwa kupakia taarifa."
      );
    } finally {
      setHtmlLoading(false);
    }
  };

  useEffect(() => {
    if (selectedId) {
      void loadHtml(selectedId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // ==========================================================
  // PRINT (iframe)
  // ==========================================================
  const handlePrint = () => {
    const iframe = document.getElementById("print-iframe") as HTMLIFrameElement;
    if (iframe?.contentWindow) {
      iframe.contentWindow.print();
    } else {
      window.print();
    }
  };

  // ==========================================================
  // LOADING
  // ==========================================================
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia maingizo...
      </div>
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================
  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2">
          <FiFileText className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">Print Statement</h1>
            <p className="text-xs text-slate-500">
              Taarifa ya Mhazini wa Kanisa
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => void loadEntries()}
            disabled={loading}
            className="btn inline-flex items-center gap-1 text-xs disabled:opacity-50"
          >
            <FiRefreshCw
              size={14}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={handlePrint}
            disabled={!html || htmlLoading}
            className="btn-primary inline-flex items-center gap-1 text-xs disabled:opacity-50"
          >
            <FiPrinter size={14} />
            Chapisha
          </button>
        </div>
      </div>

      {/* ERROR */}
      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200 print:hidden">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* ENTRY PICKER */}
      {entries.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">
              Chagua ingizo:
            </span>
            <select
              className="input max-w-[300px]"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {entries.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.date || entry.month} · Sabato{" "}
                  {entry.sabbath_number || "—"}
                </option>
              ))}
            </select>

            <Link
              to={`/entries/${selectedId}`}
              className="btn inline-flex items-center gap-1 text-xs ml-auto"
            >
              <FiArrowLeft size={14} />
              Fungua ingizo
            </Link>
          </div>
        </div>
      )}

      {/* NO ENTRIES */}
      {entries.length === 0 && !err && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
          <FiFileText size={40} className="mx-auto mb-2 text-slate-300" />
          <p className="text-sm">Hakuna maingizo ya mwezi huu.</p>
        </div>
      )}

      {/* HTML IFRAME (kama EntryReport) */}
      {entries.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          {htmlLoading ? (
            <div className="flex items-center justify-center py-20 text-slate-500">
              <FiLoader className="animate-spin mr-2" size={20} />
              Inapakia taarifa...
            </div>
          ) : html ? (
            <iframe
              id="print-iframe"
              title="Print Statement"
              srcDoc={html}
              className="w-full"
              style={{ minHeight: "1100px", border: "none" }}
            />
          ) : (
            <div className="text-center text-slate-400 py-10 text-sm">
              Hakuna taarifa ya kuonyesha.
            </div>
          )}
        </div>
      )}
    </div>
  );
}