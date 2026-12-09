
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  FiClipboard,
  FiPlus,
  FiSearch,
  FiBriefcase,
  FiRefreshCw,
  FiLoader,
  FiAlertCircle,
  FiInfo,
  FiInbox,
  FiEye,
  FiCheckCircle,
  FiClock,
  FiXCircle,
  FiDollarSign,
} from "react-icons/fi";

import { api } from "../../lib/api";
import { money } from "../../lib/format";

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
  created_at: string;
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

// ============================================================
// STATUS CONFIGURATION
// ============================================================

type StatusConfig = {
  label: string;
  color: string;
  icon: ReactNode;
};

const STATUS_CONFIG: Record<string, StatusConfig> = {
  INASUBIRI: {
    label: "Inasubiri",
    color: "bg-slate-50 text-slate-700 border-slate-200",
    icon: <FiClock size={11} />,
  },
  AMEKAGULIWA: {
    label: "Amekaguliwa",
    color: "bg-amber-50 text-amber-700 border-amber-200",
    icon: <FiEye size={11} />,
  },
  IMEIDHINISHWA: {
    label: "Imeidhinishwa",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: <FiCheckCircle size={11} />,
  },
  IMEKATAA: {
    label: "Imekataa",
    color: "bg-red-50 text-red-700 border-red-200",
    icon: <FiXCircle size={11} />,
  },
  IMELIPWA: {
    label: "Imelipwa",
    color: "bg-brand-50 text-brand-700 border-brand-200",
    icon: <FiDollarSign size={11} />,
  },
};

// ============================================================
// SAFE API FETCH
// ============================================================

async function safeGet<T>(
  url: string,
  config?: Record<string, unknown>
): Promise<T[]> {
  try {
    const response = await api.get(url, config);
    const data = response.data;

    if (Array.isArray(data)) {
      return data as T[];
    }

    if (data && Array.isArray(data.results)) {
      return data.results as T[];
    }

    return [];
  } catch (error: unknown) {
    const status =
      typeof error === "object" &&
      error !== null &&
      "response" in error
        ? (error as { response?: { status?: number } }).response?.status
        : undefined;

    if ([401, 403, 404].includes(status ?? 0)) {
      console.warn(`[Requisitions] ${url} → ${status} (ignored)`);
      return [];
    }

    throw error;
  }
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function RequisitionList() {
  // ----------------------------------------------------------
  // STATE
  // ----------------------------------------------------------

  const [churches, setChurches] = useState<Church[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [deptFilter, setDeptFilter] = useState("");

  // ----------------------------------------------------------
  // LOAD DATA
  // ----------------------------------------------------------

  const load = async (silent = false): Promise<void> => {
    if (!silent) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    setErr("");
    setWarnings([]);

    const params: Record<string, string> = {};

    if (activeChurchId) {
      params.church = activeChurchId;
    }

    if (statusFilter) {
      params.status = statusFilter;
    }

    try {
      const [churchResult, departmentResult, requisitionResult] =
        await Promise.allSettled([
          safeGet<Church>("/churches/"),
          safeGet<Department>("/departments/"),
          safeGet<Requisition>("/requisitions/", { params }),
        ]);

      const newWarnings: string[] = [];

      // Churches
      if (churchResult.status === "fulfilled") {
        const churchData = churchResult.value;
        setChurches(churchData);

        if (!activeChurchId && churchData.length > 0) {
          const firstChurchId = churchData[0].id;

          setActiveChurchId(firstChurchId);
          localStorage.setItem(
            "lcts:activeChurchId",
            firstChurchId
          );
        }
      } else {
        setChurches([]);
        newWarnings.push("Makanisa hayakupatikana.");
      }

      // Departments
      if (departmentResult.status === "fulfilled") {
        setDepartments(departmentResult.value);
      } else {
        setDepartments([]);
        newWarnings.push("Idara hazikupatikana.");
      }

      // Requisitions
      if (requisitionResult.status === "fulfilled") {
        setRequisitions(requisitionResult.value);
      } else {
        setRequisitions([]);
        newWarnings.push("Maombi hayakupatikana.");
      }

      setWarnings(newWarnings);

      if (
        churchResult.status === "rejected" &&
        departmentResult.status === "rejected" &&
        requisitionResult.status === "rejected"
      ) {
        setErr("Imeshindikana kuwasiliana na server. Tafadhali jaribu tena.");
      }
    } catch (error) {
      console.error("[RequisitionList] Loading error:", error);
      setErr("Kuna tatizo wakati wa kupakia taarifa za maombi.");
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

    // load is intentionally triggered when these filters change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChurchId, statusFilter]);

  // ----------------------------------------------------------
  // ACTIVE CHURCH
  // ----------------------------------------------------------

  const activeChurch = useMemo(() => {
    return (
      churches.find((church) => church.id === activeChurchId) ||
      churches[0]
    );
  }, [churches, activeChurchId]);

  // ----------------------------------------------------------
  // FILTER REQUISITIONS
  // ----------------------------------------------------------

  const filtered = useMemo(() => {
    const search = q.trim().toLowerCase();

    return requisitions
      .filter((requisition) => {
        const matchesSearch =
          !search ||
          (requisition.code || "").toLowerCase().includes(search) ||
          (requisition.requested_by || "").toLowerCase().includes(search) ||
          (requisition.reason || "").toLowerCase().includes(search) ||
          (requisition.department_name || "").toLowerCase().includes(search);

        const matchesDepartment =
          !deptFilter || requisition.department === deptFilter;

        return matchesSearch && matchesDepartment;
      })
      .sort((a, b) => {
        return (b.created_at || "").localeCompare(a.created_at || "");
      });
  }, [requisitions, q, deptFilter]);

  // ----------------------------------------------------------
  // SUMMARY
  // ----------------------------------------------------------

  const summary = useMemo(() => {
    const total = filtered.reduce(
      (sum, requisition) => sum + toNumber(requisition.amount),
      0
    );

    const pending = filtered.filter(
      (requisition) => requisition.status === "INASUBIRI"
    ).length;

    const approved = filtered.filter(
      (requisition) => requisition.status === "IMEIDHINISHWA"
    ).length;

    const paid = filtered.filter(
      (requisition) => requisition.status === "IMELIPWA"
    ).length;

    return {
      total,
      pending,
      approved,
      paid,
    };
  }, [filtered]);

  // ----------------------------------------------------------
  // DEPARTMENT NAME
  // ----------------------------------------------------------

  const getDeptName = (id: string): string => {
    return departments.find((department) => department.id === id)?.name || id || "—";
  };

  // ----------------------------------------------------------
  // LOADING SCREEN
  // ----------------------------------------------------------

  if (loading && churches.length === 0 && requisitions.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia maombi...
      </div>
    );
  }

  // ----------------------------------------------------------
  // MAIN RENDER
  // ----------------------------------------------------------

  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiClipboard size={22} />
          </div>

          <div>
            <h1 className="page-title mb-0">
              Maombi ya Matumizi
            </h1>

            <p className="text-sm text-slate-500">
              {activeChurch?.name || "Kanisa"} · {filtered.length} maombi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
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

          <Link
            to="/requisitions/new"
            className="btn-primary inline-flex items-center gap-1.5"
          >
            <FiPlus size={16} />
            Ombi Jipya
          </Link>
        </div>
      </div>

      {/* WARNINGS */}
      {warnings.length > 0 && (
        <div className="flex items-start gap-2 bg-amber-50 text-amber-800 text-sm px-3 py-2 rounded-lg border border-amber-200">
          <FiInfo size={16} className="mt-0.5 shrink-0" />

          <div>
            <div className="font-semibold">
              Baadhi ya data haikupatikana:
            </div>

            <ul className="list-disc list-inside mt-1 text-xs">
              {warnings.map((warning, index) => (
                <li key={`${index}-${warning}`}>{warning}</li>
              ))}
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
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">
              Jumla ya Kiasi
            </div>

            <div className="text-xl font-bold text-slate-800 mt-1">
              {money(summary.total)}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <FiClock size={12} />
              Zinasubiri
            </div>

            <div className="text-xl font-bold text-slate-700 mt-1">
              {summary.pending}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <FiCheckCircle size={12} className="text-emerald-600" />
              Zimeidhinishwa
            </div>

            <div className="text-xl font-bold text-emerald-700 mt-1">
              {summary.approved}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <FiDollarSign size={12} className="text-brand-600" />
              Zimelipwa
            </div>

            <div className="text-xl font-bold text-brand-700 mt-1">
              {summary.paid}
            </div>
          </div>
        </div>
      )}

      {/* FILTERS */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col lg:flex-row gap-2">
        {/* SEARCH */}
        <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
          <FiSearch className="text-slate-400" />

          <input
            type="text"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Tafuta code, muombaji, au sababu..."
            className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
          />
        </div>

        {/* STATUS FILTER */}
        <select
          className="input lg:max-w-[180px]"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="">Hali zote</option>
          <option value="INASUBIRI">Inasubiri</option>
          <option value="AMEKAGULIWA">Amekaguliwa</option>
          <option value="IMEIDHINISHWA">Imeidhinishwa</option>
          <option value="IMEKATAA">Imekataa</option>
          <option value="IMELIPWA">Imelipwa</option>
        </select>

        {/* DEPARTMENT FILTER */}
        <select
          className="input lg:max-w-[200px]"
          value={deptFilter}
          onChange={(event) => setDeptFilter(event.target.value)}
        >
          <option value="">Idara zote</option>

          {departments.map((department) => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </select>
      </div>

      {/* REQUISITIONS TABLE */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
          <FiInbox
            size={40}
            className="mx-auto mb-2 text-slate-300"
          />

          <p className="text-sm">
            Hakuna maombi yaliyopatikana.
          </p>

          <Link
            to="/requisitions/new"
            className="btn-primary mt-4 inline-flex items-center gap-1"
          >
            <FiPlus size={14} />
            Wasilisha Ombi la Kwanza
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Code
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Idara
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Muombaji
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                  Kiasi
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                  Hali
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">
                  Vitendo
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filtered.map((requisition) => {
                const config = STATUS_CONFIG[requisition.status] ?? {
                  label: requisition.status || "Haijulikani",
                  color: "bg-slate-50 text-slate-700 border-slate-200",
                  icon: null,
                };

                return (
                  <tr
                    key={requisition.id}
                    className="hover:bg-brand-50/50"
                  >
                    <td className="p-3 font-mono text-xs text-slate-600">
                      {requisition.code || requisition.id.slice(0, 8)}
                    </td>

                    <td className="p-3 text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        <FiBriefcase
                          className="text-slate-400"
                          size={12}
                        />

                        {requisition.department_name ||
                          getDeptName(requisition.department)}
                      </span>
                    </td>

                    <td className="p-3 text-slate-600 text-xs">
                      {requisition.requested_by || "—"}
                    </td>

                    <td className="p-3 text-right font-semibold text-slate-800">
                      {formatMoney(requisition.amount)}
                    </td>

                    <td className="p-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${config.color}`}
                      >
                        {config.icon}
                        {config.label}
                      </span>
                    </td>

                    <td className="p-3 text-center">
                      <Link
                        className="btn inline-flex items-center gap-1 text-xs"
                        to={`/requisitions/${requisition.id}`}
                      >
                        <FiEye size={12} />
                        Fungua
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>

            <tfoot className="bg-brand-50">
              <tr>
                <td
                  colSpan={3}
                  className="p-3 font-bold text-brand-900"
                >
                  JUMLA
                </td>

                <td className="p-3 text-right font-bold text-brand-900">
                  {money(summary.total)}
                </td>

                <td colSpan={2}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
