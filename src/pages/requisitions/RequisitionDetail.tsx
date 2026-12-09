
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import {
  FiArrowLeft,
  FiClock,
  FiEye,
  FiCheckCircle,
  FiXCircle,
  FiDollarSign,
  FiBriefcase,
  FiUser,
  FiCalendar,
  FiLoader,
  FiAlertCircle,
  FiRefreshCw,
  FiPaperclip,
  FiFileText,
  FiInfo,
} from "react-icons/fi";

import { api } from "../../lib/api";
import { money, dateFmt } from "../../lib/format";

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
  approved_by: string;
  amount: string | number;
  reason: string;
  needed_by: string | null;
  status: string;
  approved_at: string | null;
  rejection_reason: string;
  created_at: string;
  attachments: Attachment[];
};

type StatusConfig = {
  label: string;
  color: string;
  icon: ReactNode;
  step: number;
};

// ============================================================
// HELPERS
// ============================================================

function toNumber(value: string | number | null | undefined): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  const parsed = Number(
    String(value ?? "0").replace(/,/g, "").trim()
  );

  return Number.isFinite(parsed) ? parsed : 0;
}

function formatMoney(value: string | number | null | undefined): string {
  return money(toNumber(value));
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (
      error as {
        response?: {
          data?: {
            detail?: string;
            message?: string;
          };
        };
      }
    ).response;

    return (
      response?.data?.detail ||
      response?.data?.message ||
      fallback
    );
  }

  return fallback;
}

// ============================================================
// STATUS CONFIGURATION
// ============================================================

const STATUS_CONFIG: Record<string, StatusConfig> = {
  INASUBIRI: {
    label: "Inasubiri",
    color: "bg-slate-100 text-slate-700 border-slate-200",
    icon: <FiClock size={14} />,
    step: 1,
  },

  AMEKAGULIWA: {
    label: "Amekaguliwa",
    color: "bg-amber-50 text-amber-700 border-amber-200",
    icon: <FiEye size={14} />,
    step: 2,
  },

  IMEIDHINISHWA: {
    label: "Imeidhinishwa",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: <FiCheckCircle size={14} />,
    step: 3,
  },

  IMEKATAA: {
    label: "Imekataa",
    color: "bg-red-50 text-red-700 border-red-200",
    icon: <FiXCircle size={14} />,
    step: -1,
  },

  IMELIPWA: {
    label: "Imelipwa",
    color: "bg-brand-50 text-brand-700 border-brand-200",
    icon: <FiDollarSign size={14} />,
    step: 5,
  },
};

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function RequisitionDetail() {
  const { id } = useParams<{ id: string }>();

  // ----------------------------------------------------------
  // STATE
  // ----------------------------------------------------------

  const [requisition, setRequisition] = useState<Requisition | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [err, setErr] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const [rejecting, setRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  // ----------------------------------------------------------
  // LOAD REQUISITION
  // ----------------------------------------------------------

  const load = async (silent = false): Promise<void> => {
    if (!id) {
      setErr("Namba ya ombi haijapatikana.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setErr("");

    try {
      const response = await api.get(`/requisitions/${id}/`);

      setRequisition(response.data as Requisition);
    } catch (error: unknown) {
      console.error("[RequisitionDetail] Load error:", error);

      const statusCode =
        typeof error === "object" &&
        error !== null &&
        "response" in error
          ? (
              error as {
                response?: { status?: number };
              }
            ).response?.status
          : undefined;

      if (statusCode === 404) {
        setRequisition(null);
        setErr("Ombi hili halijapatikana.");
      } else {
        setErr(
          getErrorMessage(
            error,
            "Imeshindwa kupakia taarifa za ombi."
          )
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ----------------------------------------------------------
  // EFFECT
  // ----------------------------------------------------------

  useEffect(() => {
    void load();

    // Load again when the requisition ID changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // ----------------------------------------------------------
  // REQUISITION ACTIONS
  // ----------------------------------------------------------

  const doAction = async (
    action: string,
    body: Record<string, unknown> = {}
  ): Promise<void> => {
    if (!requisition) return;

    setActionLoading(action);
    setErr("");

    try {
      await api.post(
        `/requisitions/${requisition.id}/${action}/`,
        body
      );

      await load(true);

      setRejecting(false);
      setRejectionReason("");
    } catch (error: unknown) {
      console.error(`[RequisitionDetail] ${action} error:`, error);

      setErr(
        getErrorMessage(
          error,
          "Imeshindwa kufanya kitendo ulichoomba."
        )
      );
    } finally {
      setActionLoading("");
    }
  };

  // ----------------------------------------------------------
  // ACTION HANDLERS
  // ----------------------------------------------------------

  const handleReview = (): void => {
    void doAction("approve", {
      approved_by: "Mchungaji",
    });
  };

  const handleApprove = (): void => {
    void doAction("approve", {
      approved_by: "Mchungaji",
    });
  };

  const handleReject = (): void => {
    if (!rejectionReason.trim()) {
      setErr("Tafadhali weka sababu ya kukataa ombi.");
      return;
    }

    void doAction("reject", {
      reason: rejectionReason.trim(),
    });
  };

  const handlePay = (): void => {
    void doAction("pay");
  };

  // ----------------------------------------------------------
  // STATUS
  // ----------------------------------------------------------

  const status = useMemo<StatusConfig>(() => {
    if (!requisition) {
      return {
        label: "Haijulikani",
        color: "bg-slate-100 text-slate-700 border-slate-200",
        icon: <FiInfo size={14} />,
        step: 0,
      };
    }

    return (
      STATUS_CONFIG[requisition.status] ?? {
        label: requisition.status || "Haijulikani",
        color: "bg-slate-100 text-slate-700 border-slate-200",
        icon: <FiInfo size={14} />,
        step: 0,
      }
    );
  }, [requisition]);

  // ----------------------------------------------------------
  // ATTACHMENTS SUMMARY
  // ----------------------------------------------------------

  const attachmentsSummary = useMemo(() => {
    const attachments = requisition?.attachments ?? [];

    const provided = attachments.filter(
      (attachment) => attachment.provided
    ).length;

    return {
      provided,
      total: attachments.length,
    };
  }, [requisition]);

  // ----------------------------------------------------------
  // LOADING SCREEN
  // ----------------------------------------------------------

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia ombi...
      </div>
    );
  }

  // ----------------------------------------------------------
  // NOT FOUND
  // ----------------------------------------------------------

  if (!requisition) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-400">
        <FiAlertCircle
          size={40}
          className="mx-auto mb-2 text-slate-300"
        />

        <p className="text-sm">
          {err || "Ombi hili halipo."}
        </p>

        <Link
          to="/requisitions"
          className="btn mt-4 inline-block"
        >
          Rudi kwenye orodha
        </Link>
      </div>
    );
  }

  // ----------------------------------------------------------
  // MAIN RENDER
  // ----------------------------------------------------------

  return (
    <div className="space-y-4 max-w-3xl">
      {/* BREADCRUMB */}

      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link
          to="/requisitions"
          className="inline-flex items-center gap-1 hover:text-brand-600"
        >
          <FiArrowLeft size={14} />
          Maombi
        </Link>

        <span className="text-slate-300">/</span>

        <span className="text-slate-700 font-medium">
          {requisition.code || requisition.id.slice(0, 8)}
        </span>
      </div>

      {/* HEADER */}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiFileText size={22} />
          </div>

          <div>
            <h1 className="page-title mb-0">
              {requisition.code || requisition.id.slice(0, 8)}
            </h1>

            <p className="text-sm text-slate-500">
              {requisition.department_name || "Idara"}
              {" · "}
              {formatMoney(requisition.amount)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg border ${status.color}`}
          >
            {status.icon}
            {status.label}
          </span>

          <button
            type="button"
            onClick={() => void load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs"
          >
            <FiRefreshCw
              size={14}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* ERROR */}

      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle
            size={16}
            className="mt-0.5 shrink-0"
          />

          <span>{err}</span>
        </div>
      )}

      {/* DETAILS */}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 bg-brand-50">
          <h2 className="font-semibold text-brand-800 text-sm">
            Taarifa za Ombi
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-100">
          <div className="p-4 space-y-3">
            <Detail
              icon={<FiBriefcase size={14} />}
              label="Idara"
              value={requisition.department_name || "—"}
            />

            <Detail
              icon={<FiDollarSign size={14} />}
              label="Kiasi"
              value={formatMoney(requisition.amount)}
              bold
            />

            <Detail
              icon={<FiUser size={14} />}
              label="Muombaji"
              value={requisition.requested_by || "—"}
            />
          </div>

          <div className="p-4 space-y-3">
            <Detail
              icon={<FiCalendar size={14} />}
              label="Tarehe ya Ombi"
              value={requisition.date ? dateFmt(requisition.date) : "—"}
            />

            <Detail
              icon={<FiCalendar size={14} />}
              label="Inahitajika lini"
              value={
                requisition.needed_by
                  ? dateFmt(requisition.needed_by)
                  : "—"
              }
            />

            <Detail
              icon={<FiUser size={14} />}
              label="Aliyeidhinisha"
              value={requisition.approved_by || "—"}
            />
          </div>
        </div>

        <div className="px-4 py-3 border-t border-slate-100">
          <div className="text-xs text-slate-500 mb-1">
            Sababu
          </div>

          <div className="text-sm text-slate-800 whitespace-pre-wrap">
            {requisition.reason || "—"}
          </div>
        </div>

        {requisition.status === "IMEKATAA" &&
          requisition.rejection_reason && (
            <div className="px-4 py-3 bg-red-50 border-t border-red-200">
              <div className="text-xs text-red-700 font-semibold mb-1">
                Sababu ya Kukataa
              </div>

              <div className="text-sm text-red-800">
                {requisition.rejection_reason}
              </div>
            </div>
          )}
      </div>

      {/* ATTACHMENTS */}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FiPaperclip
              className="text-brand-600"
              size={16}
            />

            <span className="font-semibold text-slate-800 text-sm">
              Viambatanisho
            </span>
          </div>

          <span className="text-xs text-slate-500">
            {attachmentsSummary.provided} / {attachmentsSummary.total} vimewekwa
          </span>
        </div>

        <Link
          to={`/requisitions/${requisition.id}/attachments`}
          className="btn inline-flex items-center gap-1 text-xs mt-3"
        >
          <FiEye size={12} />
          Angalia Viambatanisho
        </Link>
      </div>

      {/* APPROVAL TIMELINE */}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <h2 className="font-semibold text-slate-800 text-sm mb-3">
          Mtiririko wa Idhini
        </h2>

        <div className="space-y-2">
          <TimelineStep
            number={1}
            label="Inasubiri"
            description="Ombi limepokelewa"
            active={status.step >= 1 || status.step === -1}
            current={requisition.status === "INASUBIRI"}
          />

          <TimelineStep
            number={2}
            label="Amekaguliwa"
            description="Treasurer amekagua bajeti na viambatanisho"
            active={status.step >= 2}
            current={requisition.status === "AMEKAGULIWA"}
          />

          <TimelineStep
            number={3}
            label="Imeidhinishwa"
            description="Mchungaji / Mzee / Bodi wameidhinisha"
            active={status.step >= 3 && status.step !== -1}
            current={requisition.status === "IMEIDHINISHWA"}
            color="emerald"
          />

          {status.step === -1 && (
            <TimelineStep
              number={4}
              label="Imekataa"
              description="Ombi limekataliwa"
              active
              current
              color="red"
            />
          )}

          <TimelineStep
            number={5}
            label="Imelipwa"
            description="Baada ya kulipwa, inahamia kwenye Matumizi Halisi"
            active={status.step >= 5}
            current={requisition.status === "IMELIPWA"}
            color="brand"
          />
        </div>
      </div>

      {/* ACTIONS */}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <h2 className="font-semibold text-slate-800 text-sm mb-3">
          Vitendo
        </h2>

        {/* REVIEW */}

        {requisition.status === "INASUBIRI" && (
          <button
            type="button"
            className="btn inline-flex items-center gap-2"
            onClick={handleReview}
            disabled={actionLoading !== ""}
          >
            {actionLoading === "approve" ? (
              <>
                <FiLoader className="animate-spin" size={14} />
                Inakagua...
              </>
            ) : (
              <>
                <FiEye size={14} />
                Kagua
              </>
            )}
          </button>
        )}

        {/* APPROVE AND REJECT */}

        {requisition.status === "AMEKAGULIWA" && !rejecting && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary inline-flex items-center gap-2"
              onClick={handleApprove}
              disabled={actionLoading !== ""}
            >
              {actionLoading === "approve" ? (
                <>
                  <FiLoader className="animate-spin" size={14} />
                  Inaidhinisha...
                </>
              ) : (
                <>
                  <FiCheckCircle size={14} />
                  Idhinisha
                </>
              )}
            </button>

            <button
              type="button"
              className="btn-danger inline-flex items-center gap-2"
              onClick={() => setRejecting(true)}
              disabled={actionLoading !== ""}
            >
              <FiXCircle size={14} />
              Kataa
            </button>
          </div>
        )}

        {/* REJECTION FORM */}

        {requisition.status === "AMEKAGULIWA" && rejecting && (
          <div className="space-y-2">
            <div className="flex items-start gap-2 bg-red-50 text-red-800 text-sm px-3 py-2 rounded-lg border border-red-200">
              <FiInfo
                size={16}
                className="mt-0.5 shrink-0"
              />

              <span>
                Toa sababu ya kukataa ombi hili.
              </span>
            </div>

            <textarea
              className="input min-h-[80px]"
              placeholder="Sababu ya kukataa..."
              value={rejectionReason}
              onChange={(event) =>
                setRejectionReason(event.target.value)
              }
            />

            <div className="flex gap-2">
              <button
                type="button"
                className="btn-danger inline-flex items-center gap-2"
                onClick={handleReject}
                disabled={actionLoading !== ""}
              >
                {actionLoading === "reject" ? (
                  <>
                    <FiLoader className="animate-spin" size={14} />
                    Inakataa...
                  </>
                ) : (
                  <>
                    <FiXCircle size={14} />
                    Thibitisha Kukataa
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn"
                onClick={() => {
                  setRejecting(false);
                  setRejectionReason("");
                  setErr("");
                }}
                disabled={actionLoading !== ""}
              >
                Ghairi
              </button>
            </div>
          </div>
        )}

        {/* PAY */}

        {requisition.status === "IMEIDHINISHWA" && (
          <button
            type="button"
            className="btn-success inline-flex items-center gap-2"
            onClick={handlePay}
            disabled={actionLoading !== ""}
          >
            {actionLoading === "pay" ? (
              <>
                <FiLoader className="animate-spin" size={14} />
                Inalipa...
              </>
            ) : (
              <>
                <FiDollarSign size={14} />
                Lipa
              </>
            )}
          </button>
        )}

        {/* FINAL STATES */}

        {requisition.status === "IMEKATAA" && (
          <div className="text-sm text-red-700">
            Ombi hili limekataliwa.
          </div>
        )}

        {requisition.status === "IMELIPWA" && (
          <div className="text-sm text-emerald-700">
            Ombi hili limelipwa.
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// DETAIL COMPONENT
// ============================================================

function Detail({
  icon,
  label,
  value,
  bold = false,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div>
      <div className="text-xs text-slate-500 flex items-center gap-1">
        {icon}
        {label}
      </div>

      <div
        className={`mt-0.5 ${
          bold
            ? "font-bold text-slate-900"
            : "font-medium text-slate-800"
        }`}
      >
        {value}
      </div>
    </div>
  );
}

// ============================================================
// TIMELINE COMPONENT
// ============================================================

type TimelineColor = "brand" | "emerald" | "red";

function TimelineStep({
  number,
  label,
  description,
  active,
  current,
  color = "brand",
}: {
  number: number;
  label: string;
  description: string;
  active: boolean;
  current: boolean;
  color?: TimelineColor;
}) {
  const colorMap: Record<TimelineColor, string> = {
    brand: current
      ? "bg-brand-600 text-white"
      : active
        ? "bg-brand-100 text-brand-700"
        : "bg-slate-100 text-slate-400",

    emerald: current
      ? "bg-emerald-600 text-white"
      : active
        ? "bg-emerald-100 text-emerald-700"
        : "bg-slate-100 text-slate-400",

    red: current
      ? "bg-red-600 text-white"
      : "bg-red-100 text-red-700",
  };

  return (
    <div className="flex items-start gap-3">
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${colorMap[color]}`}
      >
        {number}
      </div>

      <div className="flex-1">
        <div
          className={`text-sm font-semibold ${
            current
              ? "text-slate-900"
              : active
                ? "text-slate-700"
                : "text-slate-400"
          }`}
        >
          {label}
        </div>

        <div className="text-xs text-slate-500">
          {description}
        </div>
      </div>
    </div>
  );
}
