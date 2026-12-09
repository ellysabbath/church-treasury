
import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import type { ReactNode } from "react";
import {
  FiArrowLeft,
  FiCheckCircle,
  FiClock,
  FiFileText,
  FiDollarSign,
  FiTrendingUp,
  FiGift,
  FiBriefcase,
  FiCheck,
  FiX,
  FiAlertCircle,
  FiUser,
  FiLoader,
  FiRefreshCw,
} from "react-icons/fi";
import { FaCampground } from "react-icons/fa6";
import { api } from "../../lib/api";
import { money, dateFmt } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================

type Amount = string | number;

type Entry = {
  id: string;
  church: string;
  date: string;
  sabbath_number: number;
  month: string;
  tithe: Amount;
  sadaka_total: Amount;
  camps_sec: Amount;
  camps_local: Amount;
  receipt_no: string;
  entered_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  closed: boolean;
  special_offerings: {
    id: string;
    name: string;
    amount: Amount;
  }[];
  dept_incomes: {
    department: string;
    amount: Amount;
  }[];
};

type Department = {
  id: string;
  name: string;
};

// ============================================================
// HELPERS
// ============================================================

function toNumber(value: Amount | null | undefined): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, "").trim());
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

function formatMoney(value: Amount | null | undefined): string {
  return money(toNumber(value));
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = error.response;

    if (
      typeof response === "object" &&
      response !== null &&
      "data" in response
    ) {
      const data = response.data;

      if (
        typeof data === "object" &&
        data !== null &&
        "detail" in data &&
        typeof data.detail === "string"
      ) {
        return data.detail;
      }
    }
  }

  return fallback;
}

function extractList<T>(data: unknown): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }

  if (
    typeof data === "object" &&
    data !== null &&
    "results" in data &&
    Array.isArray(data.results)
  ) {
    return data.results as T[];
  }

  return [];
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function EntryDetail() {
  const { id } = useParams<{ id: string }>();

  const [entry, setEntry] = useState<Entry | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [approving, setApproving] = useState(false);

  // ==========================================================
  // LOAD DATA
  // ==========================================================

  const load = async (silent = false) => {
    if (!id) {
      setEntry(null);
      setErr("Kitambulisho cha ingizo hakipo.");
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
      const [entryResult, departmentResult] = await Promise.allSettled([
        api.get(`/entries/${id}/`),
        api.get("/departments/"),
      ]);

      if (entryResult.status === "fulfilled") {
        setEntry(entryResult.value.data as Entry);
      } else {
        setEntry(null);
        setErr(
          getErrorMessage(
            entryResult.reason,
            "Ingizo halipo au imeshindwa kupakiwa."
          )
        );
      }

      if (departmentResult.status === "fulfilled") {
        setDepartments(
          extractList<Department>(departmentResult.value.data)
        );
      }
    } catch (error: unknown) {
      setErr(
        getErrorMessage(error, "Imeshindwa kupakia taarifa za ingizo.")
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // ==========================================================
  // COMPUTE TOTALS
  // ==========================================================

  const secTotal = useMemo(() => {
    if (!entry) return 0;

    const specials = (entry.special_offerings || []).reduce(
      (sum, item) => sum + toNumber(item.amount),
      0
    );

    return (
      toNumber(entry.tithe) +
      toNumber(entry.sadaka_total) * 0.5 +
      toNumber(entry.camps_sec) +
      specials
    );
  }, [entry]);

  const churchTotal = useMemo(() => {
    if (!entry) return 0;

    const departmentTotal = (entry.dept_incomes || []).reduce(
      (sum, item) => sum + toNumber(item.amount),
      0
    );

    return (
      toNumber(entry.sadaka_total) * 0.5 +
      toNumber(entry.camps_local) +
      departmentTotal
    );
  }, [entry]);

  // ==========================================================
  // DEPARTMENT NAME
  // ==========================================================

  const getDeptName = (deptId: string): string => {
    return departments.find((department) => department.id === deptId)?.name
      || deptId;
  };

  // ==========================================================
  // APPROVE ENTRY
  // ==========================================================

  const approve = async () => {
    if (!entry) return;

    setApproving(true);
    setErr("");

    try {
      await api.post(`/entries/${entry.id}/approve/`);

      setConfirming(false);
      await load(true);
    } catch (error: unknown) {
      setErr(
        getErrorMessage(error, "Imeshindwa kuidhinisha ingizo.")
      );
    } finally {
      setApproving(false);
    }
  };

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia ingizo...
      </div>
    );
  }

  // ==========================================================
  // NOT FOUND
  // ==========================================================

  if (!entry) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-400">
        <FiAlertCircle
          size={40}
          className="mx-auto mb-2 text-slate-300"
        />

        <p className="text-sm">
          {err || "Ingizo hili halipo."}
        </p>

        <Link to="/entries" className="btn mt-4 inline-block">
          Rudi kwenye orodha
        </Link>
      </div>
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="space-y-4">

      {/* BREADCRUMB */}

      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link
          to="/entries"
          className="inline-flex items-center gap-1 hover:text-brand-600"
        >
          <FiArrowLeft size={14} />
          Sabbath Entries
        </Link>

        <span className="text-slate-300">/</span>

        <span className="text-slate-700 font-medium">
          {dateFmt(entry.date)}
        </span>
      </div>

      {/* HEADER */}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiFileText className="text-brand-600" size={22} />

          <div>
            <h1 className="page-title mb-0">
              Ingizo la {dateFmt(entry.date)}
            </h1>

            <p className="text-xs text-slate-500">
              Sabato ya {entry.sabbath_number} · Risiti{" "}
              {entry.receipt_no || "—"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {entry.closed ? (
            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium px-2.5 py-1 rounded-lg">
              <FiCheckCircle size={14} />
              Imefungwa
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 text-xs font-medium px-2.5 py-1 rounded-lg">
              <FiClock size={14} />
              Wazi
            </span>
          )}

          <button
            type="button"
            onClick={() => void load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs disabled:opacity-50"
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
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* GRAND TOTAL CARDS */}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-5">
          <div className="text-sm opacity-90 flex items-center gap-1.5">
            <FiTrendingUp size={16} />
            Jumla ya Amana (SEC)
          </div>

          <div className="text-2xl font-bold mt-1">
            {money(secTotal)}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="text-sm text-slate-500 flex items-center gap-1.5">
            <FiBriefcase size={16} />
            Jumla ya Kanisa
          </div>

          <div className="text-2xl font-bold mt-1 text-slate-800">
            {money(churchTotal)}
          </div>
        </div>
      </div>

      {/* SEC BREAKDOWN */}

      <Section
        title="Mgawanyo wa Amana (SEC)"
        icon={<FiTrendingUp size={16} />}
      >
        <Row
          icon={<FiDollarSign size={14} />}
          label="Zaka (100%)"
          value={formatMoney(entry.tithe)}
        />

        <Row
          icon={<FiTrendingUp size={14} />}
          label="Sadaka 50% (SEC)"
          value={money(toNumber(entry.sadaka_total) * 0.5)}
        />

        <Row
          icon={<FaCampground size={14} />}
          label="Makambi (SEC)"
          value={formatMoney(entry.camps_sec)}
        />

        {(entry.special_offerings || []).map((special, index) => (
          <Row
            key={special.id || index}
            icon={<FiGift size={14} />}
            label={special.name || `Sadaka Maalum ${index + 1}`}
            value={formatMoney(special.amount)}
          />
        ))}

        <div className="flex justify-between items-center px-4 py-3 bg-brand-50 border-t border-brand-100">
          <span className="font-semibold text-brand-900">
            JUMLA (SEC)
          </span>

          <span className="font-bold text-brand-900">
            {money(secTotal)}
          </span>
        </div>
      </Section>

      {/* CHURCH BREAKDOWN */}

      <Section
        title="Mgawanyo wa Kanisa Mahalia"
        icon={<FiBriefcase size={16} />}
      >
        <Row
          icon={<FiTrendingUp size={14} />}
          label="Sadaka 50% (Kanisa)"
          value={money(toNumber(entry.sadaka_total) * 0.5)}
        />

        <Row
          icon={<FaCampground size={14} />}
          label="Makambi (Local)"
          value={formatMoney(entry.camps_local)}
        />

        {(entry.dept_incomes || [])
          .filter((item) => toNumber(item.amount) > 0)
          .map((item) => (
            <Row
              key={item.department}
              icon={<FiBriefcase size={14} />}
              label={getDeptName(item.department)}
              value={formatMoney(item.amount)}
            />
          ))}

        <div className="flex justify-between items-center px-4 py-3 bg-brand-50 border-t border-brand-100">
          <span className="font-semibold text-brand-900">
            JUMLA (Kanisa)
          </span>

          <span className="font-bold text-brand-900">
            {money(churchTotal)}
          </span>
        </div>
      </Section>

      {/* METADATA */}

      <Section
        title="Taarifa za Kumbukumbu"
        icon={<FiUser size={16} />}
      >
        <Row
          label="Aliyeweka"
          value={entry.entered_by || "—"}
        />

        <Row
          label="Aliyeidhinisha"
          value={entry.approved_by || "—"}
        />

        <Row
          label="Tarehe ya kuidhinisha"
          value={
            entry.approved_at
              ? dateFmt(entry.approved_at)
              : "—"
          }
        />
      </Section>

      {/* APPROVE ACTION */}

      {!entry.closed && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-sm text-slate-600">
            Ingizo hili bado halijafungwa. Idhinisha ili kuifunga.
          </div>

          {!confirming ? (
            <button
              type="button"
              className="btn-success inline-flex items-center gap-1"
              onClick={() => setConfirming(true)}
            >
              <FiCheck size={16} />
              Idhinisha &amp; Funga
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn-success inline-flex items-center gap-1 disabled:opacity-50"
                onClick={() => void approve()}
                disabled={approving}
              >
                {approving ? (
                  <>
                    <FiLoader
                      className="animate-spin"
                      size={14}
                    />
                    Inaidhinisha...
                  </>
                ) : (
                  <>
                    <FiCheck size={14} />
                    Ndiyo
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn inline-flex items-center gap-1"
                onClick={() => setConfirming(false)}
                disabled={approving}
              >
                <FiX size={14} />
                Hapana
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================
// SUB-COMPONENTS
// ============================================================

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-brand-50">
        <span className="text-brand-700">{icon}</span>

        <h2 className="font-semibold text-brand-800 text-sm">
          {title}
        </h2>
      </div>

      <div className="divide-y divide-slate-100">
        {children}
      </div>
    </div>
  );
}

function Row({
  icon,
  label,
  value,
}: {
  icon?: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-brand-50/40">
      <span className="text-slate-600 flex items-center gap-2">
        {icon && (
          <span className="text-slate-400">
            {icon}
          </span>
        )}
        {label}
      </span>

      <span className="font-medium text-slate-800">
        {value}
      </span>
    </div>
  );
}
