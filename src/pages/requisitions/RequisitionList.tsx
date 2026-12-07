import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiClipboard, FiPlus, FiSearch, FiFilter, FiCalendar,
  FiBriefcase, FiRefreshCw, FiLoader, FiAlertCircle,
  FiInfo, FiInbox, FiEye, FiCheckCircle, FiClock,
  FiXCircle, FiDollarSign,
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
// STATUS HELPERS
// ============================================================
const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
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
      console.warn(`[Requisitions] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function RequisitionList() {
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
    if (statusFilter) params.status = statusFilter;

    const [c, d, r] = await Promise.allSettled([
      safeGet<Church>("/churches/"),
      safeGet<Department>("/departments/"),
      safeGet<Requisition>("/requisitions/", { params }),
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

    if (d.status === "fulfilled") setDepartments(d.value);
    else {
      setDepartments([]);
      warns.push("Idara hazikupatikana.");
    }

    if (r.status === "fulfilled") setRequisitions(r.value);
    else {
      setRequisitions([]);
      warns.push("Maombi hayakupatikana.");
    }

    if (warns.length) setWarnings(warns);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChurchId, statusFilter]);

  // ============================================================
  // COMPUTE
  // ============================================================
  const activeChurch = useMemo(
    () => churches.find((c) => c.id === activeChurchId) || churches[0],
    [churches, activeChurchId]
  );

  const filtered = useMemo(() => {
    return requisitions
      .filter((r) => {
        const matchesQ =
          !q ||
          (r.code || "").toLowerCase().includes(q.toLowerCase()) ||
          (r.requested_by || "").toLowerCase().includes(q.toLowerCase()) ||
          (r.reason || "").toLowerCase().includes(q.toLowerCase());
        const matchesDept = !deptFilter || r.department === deptFilter;
        return matchesQ && matchesDept;
      })
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }, [requisitions, q, deptFilter]);

  const summary = useMemo(() => {
    const total = filtered.reduce((s, r) => s + Number(r.amount), 0);
    const pending = filtered.filter((r) => r.status === "INASUBIRI").length;
    const approved = filtered.filter((r) => r.status === "IMEIDHINISHWA").length;
    const paid = filtered.filter((r) => r.status === "IMELIPWA").length;
    return { total, pending, approved, paid };
  }, [filtered]);

  const getDeptName = (id: string) =>
    departments.find((d) => d.id === id)?.name || id;

  // ============================================================
  // LOADING
  // ============================================================
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia maombi...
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
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs"
          >
            <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <Link
            to="/requisitions/new"
            className="btn-primary inline-flex items-center gap-1.5"
          >
            <FiPlus size={16} /> Ombi Jipya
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
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Jumla ya Kiasi</div>
            <div className="text-xl font-bold text-slate-800 mt-1">{money(summary.total)}</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <FiClock size={12} /> Zinasubiri
            </div>
            <div className="text-xl font-bold text-slate-700 mt-1">{summary.pending}</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <FiCheckCircle size={12} className="text-emerald-600" /> Zimeidhinishwa
            </div>
            <div className="text-xl font-bold text-emerald-700 mt-1">{summary.approved}</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <FiDollarSign size={12} className="text-brand-600" /> Zimelipwa
            </div>
            <div className="text-xl font-bold text-brand-700 mt-1">{summary.paid}</div>
          </div>
        </div>
      )}

      {/* FILTERS */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col lg:flex-row gap-2">
        <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
          <FiSearch className="text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tafuta code, muombaji, au sababu..."
            className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
          />
        </div>
        <select
          className="input lg:max-w-[180px]"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Hali zote</option>
          <option value="INASUBIRI">Inasubiri</option>
          <option value="AMEKAGULIWA">Amekaguliwa</option>
          <option value="IMEIDHINISHWA">Imeidhinishwa</option>
          <option value="IMEKATAA">Imekataa</option>
          <option value="IMELIPWA">Imelipwa</option>
        </select>
        <select
          className="input lg:max-w-[200px]"
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
        >
          <option value="">Idara zote</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>

      {/* TABLE */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
          <FiInbox size={40} className="mx-auto mb-2 text-slate-300" />
          <p className="text-sm">Hakuna maombi yaliyopatikana.</p>
          <Link
            to="/requisitions/new"
            className="btn-primary mt-4 inline-flex items-center gap-1"
          >
            <FiPlus size={14} /> Wasilisha Ombi la Kwanza
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Code</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Idara</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Muombaji</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Kiasi</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Hali</th>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Vitendo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => {
                const cfg = STATUS_CONFIG[r.status] ?? {
                  label: r.status,
                  color: "bg-slate-50 text-slate-700 border-slate-200",
                  icon: null,
                };
                return (
                  <tr key={r.id} className="hover:bg-brand-50/50">
                    <td className="p-3 font-mono text-xs text-slate-600">
                      {r.code || r.id.slice(0, 8)}
                    </td>
                    <td className="p-3 text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        <FiBriefcase className="text-slate-400" size={12} />
                        {r.department_name || getDeptName(r.department)}
                      </span>
                    </td>
                    <td className="p-3 text-slate-600 text-xs">
                      {r.requested_by || "—"}
                    </td>
                    <td className="p-3 text-right font-semibold text-slate-800">
                      {money(r.amount)}
                    </td>
                    <td className="p-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${cfg.color}`}>
                        {cfg.icon}
                        {cfg.label}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <Link
                        className="btn inline-flex items-center gap-1 text-xs"
                        to={`/requisitions/${r.id}`}
                      >
                        <FiEye size={12} /> Fungua
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-brand-50">
              <tr>
                <td colSpan={3} className="p-3 font-bold text-brand-900">JUMLA</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(summary.total)}</td>
                <td colSpan={2}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}