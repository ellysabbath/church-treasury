import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  FiArrowLeft, FiFileText, FiImage, FiFile, FiCheckCircle,
  FiXCircle, FiLoader, FiAlertCircle, FiInfo, FiPaperclip,
  FiClipboard,
} from "react-icons/fi";
import { api } from "../../lib/api";
import { money } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Attachment = {
  id: string;
  kind: string;
  provided: boolean;
  file: string | null;
  uploaded_at: string | null;
};

type Requisition = {
  id: string;
  church: string;
  code: string;
  date: string;
  department: string;
  department_name: string;
  requested_by: string;
  amount: string | number;
  reason: string;
  status: string;
  attachments: Attachment[];
};

// ============================================================
// LABELS
// ============================================================
const KIND_LABEL: Record<string, string> = {
  signed_form: "Fomu iliyojazwa & sahihi",
  quotations: "Nukuu 3 za bei",
  invoice: "Invoice / Proforma",
  photo: "Picha / Barua",
  board_minutes: "Dakika za Bodi",
};

const KIND_ICON: Record<string, React.ReactNode> = {
  signed_form: <FiClipboard size={16} />,
  quotations: <FiFileText size={16} />,
  invoice: <FiFileText size={16} />,
  photo: <FiImage size={16} />,
  board_minutes: <FiFile size={16} />,
};

// ============================================================
// MAIN
// ============================================================
export default function RequisitionAttachments() {
  const { id } = useParams<{ id: string }>();

  const [requisition, setRequisition] = useState<Requisition | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // ============================================================
  // LOAD
  // ============================================================
  useEffect(() => {
    const load = async () => {
      if (!id) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setErr("");
      try {
        const { data } = await api.get(`/requisitions/${id}/`);
        setRequisition(data);
      } catch (e: any) {
        if (e?.response?.status === 404) {
          setRequisition(null);
        } else {
          setErr(
            e?.response?.data?.detail ||
              "Imeshindwa kupakia viambatanisho."
          );
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  // ============================================================
  // LOADING
  // ============================================================
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia viambatanisho...
      </div>
    );
  }

  // ============================================================
  // NOT FOUND
  // ============================================================
  if (!requisition) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-400">
        <FiAlertCircle size={40} className="mx-auto mb-2 text-slate-300" />
        <p className="text-sm">{err || "Ombi hili halipo."}</p>
        <Link to="/requisitions" className="btn mt-4 inline-block">
          Rudi kwenye orodha
        </Link>
      </div>
    );
  }

  // ============================================================
  // COMPUTE
  // ============================================================
  const attachments = requisition.attachments || [];
  const provided = attachments.filter((a) => a.provided).length;
  const total = attachments.length;
  const allProvided = provided === total && total > 0;
  const percent = total > 0 ? (provided / total) * 100 : 0;

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-4 max-w-2xl">
      {/* BREADCRUMB */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link
          to="/requisitions"
          className="inline-flex items-center gap-1 hover:text-brand-600"
        >
          <FiArrowLeft size={14} /> Maombi
        </Link>
        <span className="text-slate-300">/</span>
        <Link
          to={`/requisitions/${requisition.id}`}
          className="inline-flex items-center gap-1 hover:text-brand-600"
        >
          {requisition.code || requisition.id}
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-700 font-medium">Viambatanisho</span>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
          <FiPaperclip size={22} />
        </div>
        <div>
          <h1 className="page-title mb-0">
            Viambatanisho vya {requisition.code || requisition.id}
          </h1>
          <p className="text-sm text-slate-500">
            {requisition.department_name} · {money(requisition.amount)}
          </p>
        </div>
      </div>

      {/* ERROR */}
      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* SUMMARY CARD */}
      <div
        className={`rounded-xl border p-4 ${
          allProvided
            ? "bg-emerald-50 border-emerald-200"
            : "bg-amber-50 border-amber-200"
        }`}
      >
        <div className="flex items-center gap-2 mb-2">
          {allProvided ? (
            <FiCheckCircle className="text-emerald-700" size={18} />
          ) : (
            <FiAlertCircle className="text-amber-700" size={18} />
          )}
          <span
            className={`font-semibold ${
              allProvided ? "text-emerald-900" : "text-amber-900"
            }`}
          >
            {allProvided
              ? "Viambatanisho vyote vimewekwa"
              : "Baadhi ya viambatanisho havijawedkwa"}
          </span>
        </div>
        <div className="flex justify-between text-xs mb-2">
          <span className={allProvided ? "text-emerald-800" : "text-amber-800"}>
            {provided} / {total} vimewekwa
          </span>
          <span className={allProvided ? "text-emerald-800" : "text-amber-800"}>
            {percent.toFixed(0)}%
          </span>
        </div>
        <div className="w-full bg-white/60 rounded-full h-2 overflow-hidden">
          <div
            className={`h-2 rounded-full transition-all ${
              allProvided ? "bg-emerald-600" : "bg-amber-500"
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {/* ATTACHMENTS LIST */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 bg-brand-50">
          <h2 className="font-semibold text-brand-800 text-sm">
            Orodha ya Viambatanisho
          </h2>
        </div>

        {attachments.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            <FiPaperclip size={32} className="mx-auto mb-2 text-slate-300" />
            <p className="text-sm">Hakuna viambatanisho vilivyowekwa.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {attachments.map((a) => (
              <div
                key={a.id}
                className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-brand-50/40"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      a.provided
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {KIND_ICON[a.kind] ?? <FiFile size={16} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-800">
                      {KIND_LABEL[a.kind] ?? a.kind}
                    </div>
                    {a.file ? (
                      <a
                        href={a.file}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-brand-600 hover:underline inline-flex items-center gap-1 mt-0.5"
                      >
                        <FiFile size={11} /> Angalia faili
                      </a>
                    ) : (
                      <div className="text-xs text-slate-400 mt-0.5">
                        Hakuna faili iliyopakiwa
                      </div>
                    )}
                  </div>
                </div>

                <div className="shrink-0">
                  {a.provided ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200">
                      <FiCheckCircle size={11} /> Ndiyo
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-red-50 text-red-700 border-red-200">
                      <FiXCircle size={11} /> Hapana
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* INFO */}
      <div className="flex items-start gap-2 bg-brand-50 text-brand-800 text-sm px-3 py-2 rounded-lg border border-brand-200">
        <FiInfo size={16} className="mt-0.5 shrink-0" />
        <span>
          Viambatanisho vinahitajika kulingana na kiasi cha ombi. Nukuu 3 za bei
          zinahitajika kama kiasi ni zaidi ya TZS 200,000.
        </span>
      </div>

      {/* ACTIONS */}
      <div className="flex justify-between gap-2">
        <Link
          to={`/requisitions/${requisition.id}`}
          className="btn inline-flex items-center gap-1"
        >
          <FiArrowLeft size={14} /> Rudi kwenye Ombi
        </Link>
      </div>
    </div>
  );
}