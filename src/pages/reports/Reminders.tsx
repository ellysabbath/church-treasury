import { useEffect, useMemo, useState } from "react";
import {
  FiAlertCircle, FiCalendar, FiRefreshCw, FiLoader,
  FiInfo, FiCheckCircle, FiClock, FiFileText,
  FiBell, FiSend, FiLock, FiInbox,
} from "react-icons/fi";
import { api } from "../../lib/api";
import { currentMonth } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Church = {
  id: string;
  name: string;
  code: string;
};

type Report = {
  id: string;
  church: string | null;
  type: string;
  month: string;
  submitted: boolean;
  submitted_at: string | null;
  generated_at: string;
  payload: any;
};

type Settings = {
  auto_submit_day: number;
  close_day: number;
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
      console.warn(`[Reminders] ${url} → ${err.response.status} (ignored)`);
      return [];
    }
    throw err;
  }
}

// ============================================================
// HELPERS
// ============================================================
function getTargetMonth(): string {
  // Mwezi uliopita — kwa sababu ripoti inatumwa mwezi unaofuata
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  return d.toISOString().slice(0, 7);
}

function getPrevMonth(m: string): string {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 2, 1);
  return d.toISOString().slice(0, 7);
}

// ============================================================
// MAIN
// ============================================================
export default function Reminders() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [settings, setSettings] = useState<Settings>({
    auto_submit_day: 10,
    close_day: 5,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );

  const targetMonth = getTargetMonth();
  const prevMonth = getPrevMonth(targetMonth);
  const today = new Date().getDate();

  // ============================================================
  // LOAD
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");
    setWarnings([]);

    const params: any = { type: "SEC_AMANA" };
    if (activeChurchId) params.church = activeChurchId;

    const [c, r, s] = await Promise.allSettled([
      safeGet<Church>("/churches/"),
      safeGet<Report>("/reports/", { params }),
      api.get("/settings/").catch(() => ({ data: [] })),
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

    if (r.status === "fulfilled") setReports(r.value);
    else {
      setReports([]);
      warns.push("Ripoti hazikupatikana.");
    }

    if (s.status === "fulfilled") {
      const list = Array.isArray(s.value.data)
        ? s.value.data
        : s.value.data?.results || [];
      const first = list[0];
      if (first?.auto_submit_day && first?.close_day) {
        setSettings({
          auto_submit_day: Number(first.auto_submit_day),
          close_day: Number(first.close_day),
        });
      }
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

  const targetReport = useMemo(
    () => reports.find((r) => r.month === targetMonth),
    [reports, targetMonth]
  );

  const prevReport = useMemo(
    () => reports.find((r) => r.month === prevMonth),
    [reports, prevMonth]
  );

  const status = useMemo(() => {
    if (targetReport?.submitted) {
      return {
        tone: "green" as const,
        icon: <FiCheckCircle size={16} />,
        label: "Imewasilishwa",
        message: `Ripoti ya ${targetMonth} imewasilishwa kwa SEC.`,
      };
    }
    if (today > settings.auto_submit_day) {
      return {
        tone: "red" as const,
        icon: <FiAlertCircle size={16} />,
        label: "Inachelewa",
        message: `Ripoti ya ${targetMonth} haijawasilishwa. Ilipaswa kuwasilishwa siku ya ${settings.auto_submit_day}.`,
      };
    }
    if (today >= settings.close_day) {
      return {
        tone: "amber" as const,
        icon: <FiClock size={16} />,
        label: "Inasubiri",
        message: `Ripoti ya ${targetMonth} inasubiri kuwasilishwa (siku ya ${settings.auto_submit_day}).`,
      };
    }
    return {
      tone: "slate" as const,
      icon: <FiInfo size={16} />,
      label: "Bado",
      message: `Mwezi wa ${targetMonth} bado haujafungwa. Funga siku ya ${settings.close_day}.`,
    };
  }, [targetReport, targetMonth, today, settings]);

  const toneClass = {
    green: "bg-emerald-50 text-emerald-800 border-emerald-200",
    red: "bg-red-50 text-red-800 border-red-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
    slate: "bg-slate-50 text-slate-800 border-slate-200",
  };

  // ============================================================
  // LOADING
  // ============================================================
  if (loading && churches.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia reminders...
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
            <FiBell size={22} />
          </div>
          <div>
            <h1 className="page-title mb-0">Arifa na Ukumbusho</h1>
            <p className="text-sm text-slate-500">
              {activeChurch?.name || "Kanisa"} · FR-E2
            </p>
          </div>
        </div>
        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="btn inline-flex items-center gap-1.5 text-xs w-fit"
        >
          <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          Refresh
        </button>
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

      {/* STATUS CARD */}
      <div className={`rounded-xl border p-5 ${toneClass[status.tone]}`}>
        <div className="flex items-center gap-2 mb-2">
          {status.icon}
          <span className="font-semibold">{status.label}</span>
        </div>
        <p className="text-sm">{status.message}</p>
      </div>

      {/* TIMELINE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <h2 className="font-semibold text-slate-800 text-sm mb-3">
          Kalenda ya Mwezi
        </h2>
        <div className="space-y-3">
          <TimelineStep
            icon={<FiLock size={16} />}
            day={settings.close_day}
            title="Funga Mwezi"
            description="Mwezi uliopita unafungwa kwa maingizo."
            done={today >= settings.close_day}
          />
          <TimelineStep
            icon={<FiSend size={16} />}
            day={settings.auto_submit_day}
            title="Tuma Amana SEC"
            description="Ripoti ya SEC inatumwa kwa Konferensi."
            done={targetReport?.submitted || false}
          />
        </div>
      </div>

      {/* INFO ROW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <FiCalendar size={14} /> Mwezi unaolengwa
          </div>
          <div className="text-xl font-bold text-slate-800 mt-1">{targetMonth}</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <FiFileText size={14} /> Ripoti ya {targetMonth}
          </div>
          <div className="text-xl font-bold mt-1">
            {targetReport?.submitted ? (
              <span className="text-emerald-700">Imewasilishwa</span>
            ) : (
              <span className="text-amber-700">Haijawasilishwa</span>
            )}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <FiFileText size={14} /> Ripoti ya {prevMonth}
          </div>
          <div className="text-xl font-bold mt-1">
            {prevReport?.submitted ? (
              <span className="text-emerald-700">Imewasilishwa</span>
            ) : (
              <span className="text-slate-500">—</span>
            )}
          </div>
        </div>
      </div>

      {/* REPORTS LIST */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 bg-brand-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FiFileText size={16} className="text-brand-700" />
            <h2 className="font-semibold text-brand-800 text-sm">
              Ripoti za {activeChurch?.name || "Kanisa"}
            </h2>
          </div>
          <span className="text-xs text-slate-500">{reports.length} ripoti</span>
        </div>

        {reports.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            <FiInbox size={32} className="mx-auto mb-2 text-slate-300" />
            <p className="text-sm">Hakuna ripoti bado.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {reports
              .slice()
              .sort((a, b) => (a.month < b.month ? 1 : -1))
              .map((r) => (
                <div key={r.id} className="px-4 py-3 flex items-center justify-between hover:bg-brand-50/30">
                  <div className="flex items-center gap-2">
                    <FiFileText className="text-slate-400" size={14} />
                    <span className="text-sm text-slate-700 font-medium">{r.month}</span>
                    <span className="text-xs text-slate-500">{r.type}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {r.submitted ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200">
                        <FiCheckCircle size={11} /> Imewasilishwa
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-amber-50 text-amber-700 border-amber-200">
                        <FiClock size={11} /> Inasubiri
                      </span>
                    )}
                    {r.submitted_at && (
                      <span className="text-xs text-slate-400">
                        {r.submitted_at.slice(0, 10)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// TIMELINE STEP
// ============================================================
function TimelineStep({
  icon, day, title, description, done,
}: {
  icon: React.ReactNode;
  day: number;
  title: string;
  description: string;
  done: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <div
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
          done
            ? "bg-emerald-100 text-emerald-700"
            : "bg-slate-100 text-slate-500"
        }`}
      >
        {done ? <FiCheckCircle size={18} /> : icon}
      </div>
      <div className="flex-1">
        <div className="text-sm font-semibold text-slate-800">
          Tarehe {day}: {title}
        </div>
        <p className="text-xs text-slate-600 mt-0.5">{description}</p>
      </div>
    </div>
  );
}