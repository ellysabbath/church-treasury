import { useEffect, useMemo, useState } from "react";
import {
  FiBarChart2, FiDollarSign, FiTrendingUp, FiGift,
  FiArrowUp, FiArrowDown, FiMinus, FiCalendar,
  FiRefreshCw, FiLoader, FiAlertCircle, FiInfo,
} from "react-icons/fi";
import { FaCampground } from "react-icons/fa6";
import { api } from "../../lib/api";
import { money, currentMonth } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Church = {
  id: string;
  name: string;
  code: string;
};

type SpecialOffering = {
  id?: string;
  name: string;
  bucket: "SEC" | "LOCAL";
  amount: string | number;
};

type Entry = {
  id: string;
  church: string;
  month: string;
  date: string;
  tithe: string | number;
  sadaka_58_sec: string | number;
  camps_sec: string | number;
  sadaka_42_local: string | number;
  majengo_local: string | number;
  camps_local: string | number;
  special_offerings?: SpecialOffering[];
  jumla_amana?: string | number;
  jumla_kanisa?: string | number;
  jumla_yote?: string | number;
};

// ============================================================
// HELPERS
// ============================================================
function toNumber(value: string | number | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, "").trim());
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

async function safeGet<T>(url: string, config?: any): Promise<T[]> {
  try {
    const { data } = await api.get(url, config);
    if (Array.isArray(data)) return data as T[];
    if (data?.results && Array.isArray(data.results)) return data.results as T[];
    return [];
  } catch (err: any) {
    if ([401, 403, 404].includes(err?.response?.status)) {
      console.warn(`[SecOverview] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// A: SEC (AMANA) BREAKDOWN
// ============================================================
function secBreakdown(entries: Entry[]) {
  let tithe = 0;
  let sadaka58 = 0;
  let camps = 0;
  let specials = 0;

  for (const e of entries) {
    tithe += toNumber(e.tithe);
    sadaka58 += toNumber(e.sadaka_58_sec);
    camps += toNumber(e.camps_sec);

    // SEC specials tu (bucket === "SEC")
    specials += (e.special_offerings || [])
      .filter((s) => s.bucket === "SEC")
      .reduce((s, x) => s + toNumber(x.amount), 0);
  }

  return {
    tithe,
    sadaka58,
    camps,
    specials,
    total: tithe + sadaka58 + camps + specials,
  };
}

// ============================================================
// B: KANISA (LOCAL) BREAKDOWN
// ============================================================
function kanisaBreakdown(entries: Entry[]) {
  let sadaka42 = 0;
  let majengo = 0;
  let camps = 0;
  let specials = 0;
  let depts = 0;

  for (const e of entries) {
    sadaka42 += toNumber(e.sadaka_42_local);
    majengo += toNumber(e.majengo_local);
    camps += toNumber(e.camps_local);

    specials += (e.special_offerings || [])
      .filter((s) => s.bucket === "LOCAL")
      .reduce((s, x) => s + toNumber(x.amount), 0);

    depts += (e as any).dept_incomes?.reduce(
      (s: number, x: any) => s + toNumber(x.amount),
      0
    ) || 0;
  }

  return {
    sadaka42,
    majengo,
    camps,
    specials,
    depts,
    total: sadaka42 + majengo + camps + specials + depts,
  };
}

// ============================================================
// MAIN
// ============================================================
export default function SecOverview() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );
  const month = currentMonth();

  const prevMonth = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 7);
  }, []);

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
  }, [activeChurchId]);

  // ============================================================
  // COMPUTE
  // ============================================================
  const activeChurch = useMemo(
    () => churches.find((c) => c.id === activeChurchId) || churches[0],
    [churches, activeChurchId]
  );

  const monthEntries = useMemo(
    () => entries.filter((e) => e.month === month),
    [entries, month]
  );

  const prevMonthEntries = useMemo(
    () => entries.filter((e) => e.month === prevMonth),
    [entries, prevMonth]
  );

  // A: SEC / Amana
  const b = useMemo(() => secBreakdown(monthEntries), [monthEntries]);
  const prev = useMemo(() => secBreakdown(prevMonthEntries), [prevMonthEntries]);

  // B: Kanisa (Local)
  const k = useMemo(() => kanisaBreakdown(monthEntries), [monthEntries]);

  // C: Jumla Kuu
  const jumlaYote = b.total + k.total;

  const diff = b.total - prev.total;
  const pct = prev.total > 0 ? (diff / prev.total) * 100 : 0;
  const sabbaths = monthEntries.length;

  // ============================================================
  // LOADING
  // ============================================================
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia SEC data...
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <div className="flex items-center gap-2">
          <FiBarChart2 className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">SEC Amana Overview</h1>
            <p className="text-xs text-slate-500">
              {activeChurch?.name || "Kanisa"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-lg px-2.5 py-1 w-fit">
            <FiCalendar size={14} /> {month}
          </span>
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs"
          >
            <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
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

      {/* ============================================================
          A: PESA YA AMANA (JIMBO) — SEC
         ============================================================ */}
      <div>
        <h2 className="text-xs font-bold text-brand-800 uppercase mb-2">
          A: Pesa ya Amana (Jimbo)
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatItem icon={<FiDollarSign size={18} />} label="Zaka" value={money(b.tithe)} />
          <StatItem icon={<FiTrendingUp size={18} />} label="58% Sadaka" value={money(b.sadaka58)} />
          <StatItem icon={<FaCampground size={18} />} label="Makambi (SEC)" value={money(b.camps)} />
          <StatItem icon={<FiGift size={18} />} label="Sadaka Nyinginezo" value={money(b.specials)} />
        </div>
      </div>

      {/* ============================================================
          B: PESA YA KANISA (LOCAL)
         ============================================================ */}
      <div>
        <h2 className="text-xs font-bold text-emerald-800 uppercase mb-2">
          B: Pesa ya Kanisa
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatItem icon={<FiTrendingUp size={18} />} label="42% Sadaka" value={money(k.sadaka42)} />
          <StatItem icon={<FiGift size={18} />} label="Majengo" value={money(k.majengo)} />
          <StatItem icon={<FaCampground size={18} />} label="Makambi (Local)" value={money(k.camps)} />
          <StatItem icon={<FiGift size={18} />} label="Sadaka Maalum" value={money(k.specials)} />
        </div>
      </div>

      {/* GRAND TOTAL + COMPARISON */}
      <div className="grid gap-3 md:grid-cols-3">
        <div className="md:col-span-2 bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-5">
          <div className="text-sm opacity-90">Jumla Kuu (A + B)</div>
          <div className="text-3xl font-bold mt-1">{money(jumlaYote)}</div>
          <div className="text-xs opacity-80 mt-1">
            Sabato zilizoingizwa: {sabbaths} · Mwezi: {month}
          </div>
          <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
            <div className="bg-white/10 rounded-lg p-2">
              <div className="opacity-80">A: Amana (SEC)</div>
              <div className="font-bold text-base">{money(b.total)}</div>
            </div>
            <div className="bg-white/10 rounded-lg p-2">
              <div className="opacity-80">B: Kanisa (Local)</div>
              <div className="font-bold text-base">{money(k.total)}</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col justify-between">
          <div>
            <div className="text-xs text-slate-500">Mwezi uliopita (Amana)</div>
            <div className="text-sm font-semibold text-slate-800 mt-1">{prevMonth}</div>
            <div className="text-lg font-bold text-slate-800 mt-1">{money(prev.total)}</div>
          </div>
          <div
            className={`mt-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg px-2.5 py-1 w-fit ${
              diff > 0
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : diff < 0
                ? "bg-red-50 text-red-700 border border-red-200"
                : "bg-slate-50 text-slate-600 border border-slate-200"
            }`}
          >
            {diff > 0 ? <FiArrowUp size={14} /> : diff < 0 ? <FiArrowDown size={14} /> : <FiMinus size={14} />}
            {diff === 0 ? "Hakuna mabadiliko" : `${Math.abs(pct).toFixed(1)}%`}
          </div>
        </div>
      </div>

      {/* BREAKDOWN BARS — A: AMANA */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
        <h2 className="font-semibold text-slate-800 text-sm">
          Mgawanyo wa Amana (A)
        </h2>
        <BreakdownBar label="Zaka" value={b.tithe} total={b.total} color="bg-brand-600" />
        <BreakdownBar label="58% Sadaka" value={b.sadaka58} total={b.total} color="bg-brand-400" />
        <BreakdownBar label="Makambi (SEC)" value={b.camps} total={b.total} color="bg-emerald-500" />
        <BreakdownBar label="Sadaka Nyinginezo" value={b.specials} total={b.total} color="bg-amber-500" />
      </div>

      {/* BREAKDOWN BARS — B: KANISA */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
        <h2 className="font-semibold text-slate-800 text-sm">
          Mgawanyo wa Kanisa (B)
        </h2>
        <BreakdownBar label="42% Sadaka" value={k.sadaka42} total={k.total} color="bg-emerald-600" />
        <BreakdownBar label="Majengo" value={k.majengo} total={k.total} color="bg-emerald-400" />
        <BreakdownBar label="Makambi (Local)" value={k.camps} total={k.total} color="bg-teal-500" />
        <BreakdownBar label="Sadaka Maalum" value={k.specials} total={k.total} color="bg-amber-500" />
        <BreakdownBar label="Mapato ya Idara" value={k.depts} total={k.total} color="bg-slate-500" />
      </div>
    </div>
  );
}

// ============================================================
// SUB-COMPONENTS
// ============================================================
function StatItem({
  icon, label, value,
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

function BreakdownBar({
  label, value, total, color,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
}) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-600 mb-1">
        <span className="font-medium">{label}</span>
        <span>
          {money(value)}{" "}
          <span className="text-slate-400">({pct.toFixed(1)}%)</span>
        </span>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
        <div
          className={`h-2 ${color} rounded-full transition-all`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}