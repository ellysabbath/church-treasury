import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import html2pdf from "html2pdf.js";
import {
  FiEye, FiDownload, FiX, FiCheckCircle, FiPlus,
  FiSearch, FiRefreshCw, FiLoader, FiAlertCircle,
  FiInfo, FiInbox, FiBook, FiCalendar,
} from "react-icons/fi";
import { api } from "../../lib/api";
import { money, dateFmt } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Church = {
  id: string;
  name: string;
  code: string;
};

type Entry = {
  id: string;
  church: string;
  date: string;
  sabbath_number: number;
  month: string;
  tithe: string | number;
  sadaka_total: string | number;
  camps_sec: string | number;
  camps_local: string | number;
  receipt_no: string;
  entered_by: string | null;
  approved_by: string | null;
  closed: boolean;
};

type PDFAction = "preview" | "download";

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
      console.warn(`[SabbathEntries] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function SabbathEntries() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );

  const [q, setQ] = useState("");
  const [month, setMonth] = useState("");

  const [selectedEntry, setSelectedEntry] = useState<Entry | null>(null);
  const [action, setAction] = useState<PDFAction | null>(null);
  const [processing, setProcessing] = useState(false);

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

    const [c, e] = await Promise.allSettled([
      safeGet<Church>("/churches/"),
      safeGet<Entry>("/entries/", { params }),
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

    if (e.status === "fulfilled") setEntries(e.value);
    else {
      setEntries([]);
      warns.push("Maingizo hayakupatikana.");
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

  const months = useMemo(
    () => Array.from(new Set(entries.map((e) => e.month))).sort().reverse(),
    [entries]
  );

  const filtered = useMemo(() => {
    return entries
      .filter((e) => {
        const matchesMonth = !month || e.month === month;
        const matchesQ =
          !q ||
          (e.receipt_no || "").toLowerCase().includes(q.toLowerCase());
        return matchesMonth && matchesQ;
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [entries, q, month]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, e) => ({
        tithe: acc.tithe + Number(e.tithe),
        sadaka: acc.sadaka + Number(e.sadaka_total),
        sec: acc.sec + Number(e.sadaka_total) * 0.5,
      }),
      { tithe: 0, sadaka: 0, sec: 0 }
    );
  }, [filtered]);

  // ============================================================
  // PDF
  // ============================================================
  const generatePDF = async (entry: Entry, pdfAction: PDFAction) => {
    const element = document.getElementById(`sabbath-pdf-${entry.id}`);
    if (!element) {
      alert("Imeshindikana kupata taarifa za PDF.");
      return;
    }

    const options = {
      margin: 10,
      filename: `sabbath-entry-${entry.receipt_no || entry.id}.pdf`,
      image: { type: "jpeg" as const, quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: {
        unit: "mm" as const,
        format: "a4" as const,
        orientation: "portrait" as const,
      },
    };

    setProcessing(true);
    try {
      if (pdfAction === "download") {
        await html2pdf().set(options).from(element).save();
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

  const openConfirmation = (entry: Entry, pdfAction: PDFAction) => {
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

  // ============================================================
  // LOADING
  // ============================================================
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia maingizo...
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiBook size={22} />
          </div>
          <div>
            <h1 className="page-title mb-0">
              Sabbath Entries — {activeChurch?.name || "Kanisa"}
            </h1>
            <p className="text-sm text-slate-500">
              {filtered.length} rekodi · Jumla SEC: {money(totals.sec)}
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
          <Link to="/entries/new" className="btn-primary inline-flex items-center gap-1.5">
            <FiPlus size={16} /> Ingizo Jipya
          </Link>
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
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Jumla ya Zaka</div>
            <div className="text-2xl font-bold text-brand-700 mt-1">{money(totals.tithe)}</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Jumla ya Sadaka</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{money(totals.sadaka)}</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">SEC 50%</div>
            <div className="text-2xl font-bold text-amber-700 mt-1">{money(totals.sec)}</div>
          </div>
        </div>
      )}

      {/* FILTERS */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col lg:flex-row gap-2">
        <div className="flex items-center gap-2">
          <FiCalendar className="text-slate-400" size={16} />
          <select
            className="input lg:max-w-[180px]"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            <option value="">Miezi yote</option>
            {months.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
          <FiSearch className="text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tafuta kwa risiti..."
            className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* TABLE */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
          <FiInbox size={40} className="mx-auto mb-2 text-slate-300" />
          <p className="text-sm">Hakuna ingizo bado.</p>
          <Link to="/entries/new" className="btn-primary mt-4 inline-flex items-center gap-1">
            <FiPlus size={14} /> Ongeza Ingizo la Kwanza
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Tarehe</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Sabato</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Zaka</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Sadaka</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">SEC 50%</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Risiti</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Vitendo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((e) => (
                <tr key={e.id} className="hover:bg-brand-50/50">
                  <td className="p-3 text-slate-700 whitespace-nowrap">{dateFmt(e.date)}</td>
                  <td className="p-3 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-brand-100 text-brand-700 text-xs font-bold">
                      {e.sabbath_number}
                    </span>
                  </td>
                  <td className="p-3 text-right font-medium text-slate-800">{money(e.tithe)}</td>
                  <td className="p-3 text-right font-medium text-slate-800">{money(e.sadaka_total)}</td>
                  <td className="p-3 text-right font-semibold text-amber-700">
                    {money(Number(e.sadaka_total) * 0.5)}
                  </td>
                  <td className="p-3 text-slate-500 font-mono text-xs">{e.receipt_no || "—"}</td>
                  <td className="p-3">
                    <div className="flex items-center justify-center gap-1 flex-wrap">
                      <Link className="btn inline-flex items-center gap-1 text-xs" to={`/entries/${e.id}`}>
                        <FiEye size={12} /> Fungua
                      </Link>
                      <button
                        type="button"
                        className="btn inline-flex items-center gap-1 text-xs"
                        onClick={() => openConfirmation(e, "preview")}
                      >
                        <FiEye size={12} /> Preview
                      </button>
                      <button
                        type="button"
                        className="btn-primary inline-flex items-center gap-1 text-xs"
                        onClick={() => openConfirmation(e, "download")}
                      >
                        <FiDownload size={12} /> PDF
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-brand-50">
              <tr>
                <td colSpan={2} className="p-3 font-bold text-brand-900">JUMLA</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(totals.tithe)}</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(totals.sadaka)}</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(totals.sec)}</td>
                <td colSpan={2}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* PDF CONTENT — offscreen */}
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
              {activeChurch?.name}
            </h1>
            <p style={{ fontSize: "13px", color: "#64748b" }}>
              {activeChurch?.code}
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
            <PDFRow label="Tarehe" value={dateFmt(selectedEntry.date)} />
            <PDFRow label="Namba ya Sabato" value={String(selectedEntry.sabbath_number)} />
            <PDFRow label="Namba ya Risiti" value={String(selectedEntry.receipt_no || "—")} />
            <PDFRow label="Zaka" value={money(selectedEntry.tithe)} />
            <PDFRow label="Sadaka" value={money(selectedEntry.sadaka_total)} />
            <PDFRow label="SEC 50%" value={money(Number(selectedEntry.sadaka_total) * 0.5)} bold />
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
                  {action === "preview" ? <FiEye size={19} /> : <FiDownload size={19} />}
                </div>
                <h3 className="font-semibold text-slate-800">Thibitisha Kitendo</h3>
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
                <PDFRow label="Tarehe" value={dateFmt(selectedEntry.date)} />
                <PDFRow label="Namba ya Risiti" value={String(selectedEntry.receipt_no || "—")} />
                <PDFRow label="Zaka" value={money(selectedEntry.tithe)} />
                <PDFRow label="Sadaka" value={money(selectedEntry.sadaka_total)} />
                <PDFRow label="SEC 50%" value={money(Number(selectedEntry.sadaka_total) * 0.5)} bold />
              </div>
            </div>

            <div className="flex justify-end gap-2 p-4 border-t border-slate-100">
              <button className="btn" onClick={closeConfirmation} disabled={processing}>
                Ghairi
              </button>
              <button
                className="btn-primary inline-flex items-center gap-2"
                onClick={confirmAction}
                disabled={processing}
              >
                {processing ? (
                  <>
                    <FiLoader className="animate-spin" size={14} /> Inatayarisha...
                  </>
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

// ============================================================
// PDF ROW
// ============================================================
function PDFRow({
  label, value, bold = false,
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
      <span style={{ fontWeight: bold ? "bold" : "500", textAlign: "right" }}>
        {value}
      </span>
    </div>
  );
}