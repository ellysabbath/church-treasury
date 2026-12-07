import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiLayers, FiHome, FiTrendingUp, FiArrowRight, FiUsers,
  FiDollarSign, FiGift, FiCalendar, FiBriefcase, FiAlertCircle,
  FiRefreshCw, FiLoader, FiInfo, FiPlus, FiX, FiSave,
  FiMapPin,
} from "react-icons/fi";
import { FaCampground } from "react-icons/fa6";
import { api } from "../../lib/api";
import { SEC_BREAKDOWN, currentMonth } from "../../lib/compute";
import { money } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Mtaa = {
  id: string;
  name: string;
  district: string;
};

type Church = {
  id: string;
  name: string;
  code: string;
  address: string;
  mtaa: string;
  mtaa_name: string;
  status: "ACTIVE" | "INACTIVE";
};

type Entry = {
  id: string;
  church: string;
  date?: string;
  sabbath_number?: number;
  month: string;
  tithe: string | number;
  sadaka_total: string | number;
  camps_sec: string | number;
  camps_local: string | number;
  receipt_no?: string;
  entered_by?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  closed?: boolean;
  special_offerings?: { id: string; name: string; amount: string | number }[];
  dept_incomes?: { department: string; amount: string | number }[];
};

type Expense = {
  id: string;
  church: string;
  month: string;
  amount: string | number;
};

type User = {
  id: string;
  church: string | null;
  name: string;
  role: string;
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
      console.warn(`[MtaaDashboard] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// MAIN
// ============================================================
export default function MtaaDashboard() {
  const nav = useNavigate();
  const [mtaas, setMtaas] = useState<Mtaa[]>([]);
  const [churches, setChurches] = useState<Church[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [creatingMtaa, setCreatingMtaa] = useState(false);
  const month = currentMonth();

  // ============================================================
  // LOAD
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");
    setWarnings([]);

    const [m, c, e, exp, u] = await Promise.allSettled([
      safeGet<Mtaa>("/mtaa/"),
      safeGet<Church>("/churches/"),
      safeGet<Entry>("/entries/", { params: { month } }),
      safeGet<Expense>("/expenses/", { params: { month } }),
      safeGet<User>("/users/"),
    ]);

    const warns: string[] = [];

    if (m.status === "fulfilled") setMtaas(m.value);
    else { setMtaas([]); warns.push("Mtaa haukupatikana."); }

    if (c.status === "fulfilled") setChurches(c.value);
    else { setChurches([]); warns.push("Makanisa hayakupatikana."); }

    if (e.status === "fulfilled") setEntries(e.value);
    else { setEntries([]); warns.push("Maingizo hayakupatikana."); }

    if (exp.status === "fulfilled") setExpenses(exp.value);
    else { setExpenses([]); warns.push("Matumizi hayakupatikana."); }

    if (u.status === "fulfilled") setUsers(u.value);
    else { setUsers([]); warns.push("Watumiaji hawakupatikana."); }

    if (warns.length) setWarnings(warns);
    if (churches.length === 0 && c.status === "rejected") {
      setErr("Imeshindwa kupakia data ya msingi. Angalia muunganisho wa backend.");
    }

    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================================================
  // CREATE MTAA
  // ============================================================
  const saveMtaa = async (payload: { name: string; district: string }) => {
    setErr("");
    try {
      await api.post("/mtaa/", payload);
      setCreatingMtaa(false);
      await load(true);
    } catch (e: any) {
      const detail =
        e?.response?.data?.detail ||
        JSON.stringify(e?.response?.data) ||
        "Imeshindwa kuunda Mtaa.";
      setErr(detail);
    }
  };

  // ============================================================
  // COMPUTE
  // ============================================================
  const perChurch = useMemo(() => {
    return churches.map((c) => {
      const ce = entries.filter((e) => e.church === c.id);
      const cexp = expenses.filter((x) => x.church === c.id);

      const normalized = ce.map((e) => ({
        id: e.id,
        churchId: e.church,
        date: e.date || "",
        sabbathNumber: (e.sabbath_number || 1) as 1 | 2 | 3 | 4 | 5,
        month: e.month,
        tithe: Number(e.tithe),
        sadakaTotal: Number(e.sadaka_total),
        campsSEC: Number(e.camps_sec),
        campsLocal: Number(e.camps_local),
        specialOfferings: (e.special_offerings || []).map((s) => ({
          name: s.name,
          amount: Number(s.amount),
        })),
        departmentIncomes: (e.dept_incomes || []).reduce(
          (acc: Record<string, number>, d) => {
            acc[d.department] = Number(d.amount);
            return acc;
          },
          {}
        ),
        receiptNo: e.receipt_no || "",
        enteredBy: e.entered_by || "",
        approvedBy: e.approved_by || undefined,
        approvedAt: e.approved_at || undefined,
        closed: e.closed ?? false,
      }));

      return {
        church: c,
        breakdown: SEC_BREAKDOWN(normalized),
        sabbaths: ce.length,
        staff: users.filter((u) => u.church === c.id).length,
        expenses: cexp.reduce((s, x) => s + Number(x.amount), 0),
      };
    });
  }, [churches, entries, expenses, users]);

  const grandTotal = perChurch.reduce((s, x) => s + x.breakdown.total, 0);
  const grandTithe = perChurch.reduce((s, x) => s + x.breakdown.tithe, 0);
  const grandSadaka = perChurch.reduce((s, x) => s + x.breakdown.sadakaSEC, 0);
  const grandCamps = perChurch.reduce((s, x) => s + x.breakdown.camps, 0);
  const totalStaff = perChurch.reduce((s, x) => s + x.staff, 0);
  const totalSabbaths = perChurch.reduce((s, x) => s + x.sabbaths, 0);

  const active = perChurch.filter((x) => x.sabbaths > 0).length;
  const inactive = perChurch.filter((x) => x.sabbaths === 0).length;

  const openChurch = (id: string) => {
    localStorage.setItem("lcts:activeChurchId", id);
    nav("/dashboard");
  };

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiLayers className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">Mtaa Dashboard</h1>
            <p className="text-xs text-slate-500">
              {mtaas.length} Mtaa · {churches.length} makanisa · {totalStaff} watumiaji · Mwezi: {month}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-lg px-2.5 py-1">
            <FiCalendar size={14} /> {month}
          </span>
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs"
            title="Refresh"
          >
            <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={() => setCreatingMtaa(true)}
            className="btn-primary inline-flex items-center gap-1.5 text-xs"
          >
            <FiPlus size={14} /> Ongeza Mtaa
          </button>
        </div>
      </div>

      {/* WARNINGS */}
      {warnings.length > 0 && (
        <div className="flex items-start gap-2 bg-amber-50 text-amber-800 text-sm px-3 py-2 rounded-lg border border-amber-200">
          <FiInfo size={16} className="mt-0.5 shrink-0" />
          <div>
            <div className="font-semibold">Baadhi ya data haikupatikana:</div>
            <ul className="list-disc list-inside mt-1 text-xs">
              {warnings.map((w, i) => (
                <li key={i}>{w}</li>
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

      {/* LOADING */}
      {loading ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-400">
          <FiLoader className="animate-spin mx-auto mb-2" size={24} />
          Inapakia data ya Mtaa...
        </div>
      ) : mtaas.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
          <FiLayers size={32} className="mx-auto mb-2 text-slate-300" />
          <div className="font-semibold text-slate-700 mb-1">Hakuna Mtaa bado</div>
          <p className="text-sm mb-4">
            Anza kwa kuunda Mtaa wako wa kwanza.
          </p>
          <button
            onClick={() => setCreatingMtaa(true)}
            className="btn-primary inline-flex items-center gap-1.5"
          >
            <FiPlus size={16} /> Ongeza Mtaa
          </button>
        </div>
      ) : churches.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
          <FiHome size={32} className="mx-auto mb-2 text-slate-300" />
          <div className="font-semibold text-slate-700 mb-1">Hakuna kanisa bado</div>
          <p className="text-sm mb-4">
            Mtaa umo tayari. Ongeza kanisa la kwanza.
          </p>
          <a
            href="/churches"
            className="btn-primary inline-flex items-center gap-1.5"
          >
            <FiPlus size={16} /> Ongeza Kanisa
          </a>
        </div>
      ) : (
        <>
          {/* GRAND TOTAL */}
          <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-5">
            <div className="text-sm opacity-90">Jumla Kuu ya Amana (Makanisa Yote)</div>
            <div className="text-3xl font-bold mt-1">{money(grandTotal)}</div>
            <div className="text-xs opacity-80 mt-1">
              Sabato {totalSabbaths} zimeingizwa · Mwezi: {month}
            </div>
          </div>

          {/* STAT CARDS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Stat icon={<FiDollarSign size={18} />} label="Zaka" value={money(grandTithe)} />
            <Stat icon={<FiTrendingUp size={18} />} label="Sadaka 50%" value={money(grandSadaka)} />
            <Stat icon={<FaCampground size={18} />} label="Makambi" value={money(grandCamps)} />
            <Stat icon={<FiHome size={18} />} label="Makanisa" value={String(churches.length)} />
          </div>

          {/* STATUS STRIP */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
              <div className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                <FiTrendingUp size={14} /> Makanisa Yaliyowasilisha
              </div>
              <div className="text-xl font-bold mt-1 text-emerald-800">{active}</div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <div className="text-xs font-medium text-red-700 flex items-center gap-1.5">
                <FiAlertCircle size={14} /> Hayajawasilisha
              </div>
              <div className="text-xl font-bold mt-1 text-red-800">{inactive}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                <FiUsers size={14} /> Watumiaji Wote
              </div>
              <div className="text-xl font-bold mt-1 text-slate-800">{totalStaff}</div>
            </div>
          </div>

          {/* PER-CHURCH CARDS */}
          <div>
            <h2 className="font-semibold text-slate-800 text-sm mb-2 flex items-center gap-2">
              <FiBriefcase size={15} className="text-brand-600" />
              Makanisa — {month}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {perChurch.map(({ church, breakdown, sabbaths, staff }) => (
                <button
                  key={church.id}
                  onClick={() => openChurch(church.id)}
                  className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 hover:shadow-md hover:border-brand-300 transition-all text-left"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
                        <FiHome size={18} />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-800 text-sm">
                          {church.name}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {church.code}
                          {church.status === "INACTIVE" && (
                            <span className="ml-1 text-red-600 font-semibold">
                              (Isiyo hai)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <FiArrowRight className="text-slate-400" size={14} />
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500 flex items-center gap-1">
                        <FiTrendingUp size={11} /> Amana
                      </span>
                      <span className="font-semibold text-slate-800">
                        {money(breakdown.total)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 flex items-center gap-1">
                        <FiDollarSign size={11} /> Zaka
                      </span>
                      <span className="text-slate-700">{money(breakdown.tithe)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 flex items-center gap-1">
                        <FiGift size={11} /> Sadaka 50%
                      </span>
                      <span className="text-slate-700">{money(breakdown.sadakaSEC)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 flex items-center gap-1">
                        <FaCampground size={11} /> Makambi
                      </span>
                      <span className="text-slate-700">{money(breakdown.camps)}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-100 pt-1.5 mt-1.5">
                      <span className="text-slate-500 flex items-center gap-1">
                        <FiUsers size={11} /> Watumiaji
                      </span>
                      <span className="text-slate-700">{staff}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 flex items-center gap-1">
                        <FiBriefcase size={11} /> Sabato
                      </span>
                      <span
                        className={
                          sabbaths > 0
                            ? "text-emerald-700 font-medium"
                            : "text-red-600 font-medium"
                        }
                      >
                        {sabbaths}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="text-center text-xs text-slate-500">
            Bonyeza kanisa kuhamia kwenye dashboard yake.
          </div>
        </>
      )}

      {/* CREATE MTAA MODAL */}
      {creatingMtaa && (
        <CreateMtaaModal
          onClose={() => setCreatingMtaa(false)}
          onSave={saveMtaa}
        />
      )}
    </div>
  );
}

// ============================================================
// CREATE MTAA MODAL
// ============================================================
function CreateMtaaModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (payload: { name: string; district: string }) => void;
}) {
  const [name, setName] = useState("");
  const [district, setDistrict] = useState("");

  const canSave = name.trim() && district.trim();

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
              <FiLayers size={16} />
            </div>
            <h3 className="font-semibold text-slate-800">Ongeza Mtaa Mpya</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-100 text-slate-500"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Jina la Mtaa *</span>
            <input
              className="input mt-1"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Mtaa wa Kwembe"
              autoFocus
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">
              Wilaya / District *
            </span>
            <div className="mt-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
              <FiMapPin className="text-slate-400" size={16} />
              <input
                className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Dar es Salaam"
              />
            </div>
          </label>
        </div>

        <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-100">
          <button className="btn" onClick={onClose}>
            Ghairi
          </button>
          <button
            className="btn-primary inline-flex items-center gap-1 disabled:opacity-50"
            disabled={!canSave}
            onClick={() =>
              onSave({ name: name.trim(), district: district.trim() })
            }
          >
            <FiSave size={14} /> Ongeza Mtaa
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// STAT
// ============================================================
function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span className="text-brand-600">{icon}</span>
        {label}
      </div>
      <div className="text-lg font-bold mt-1 text-slate-800">{value}</div>
    </div>
  );
}