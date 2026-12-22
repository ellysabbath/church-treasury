// ============================================================
// src/pages/budget/BudgetNew.tsx
// ============================================================
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiPlus,
  FiRefreshCw,
  FiLoader,
  FiAlertCircle,
  FiCheckCircle,
} from "react-icons/fi";

import { api } from "../../lib/api";
import { useAuth } from "../../lib/AuthContext";
import { isMchungaji, getChurchFilterParams } from "../../lib/aut";
import {
  fetchBudgets,
  createBudget,
  autoGenerateBudget,
  type Budget,
  type BudgetItem,
} from "../../lib/budgetsApi";

// ------------------------------------------------------------
// LOCAL TYPES
// ------------------------------------------------------------
type Department = {
  id: string;
  name: string;
  is_auto_sadaka: boolean;
  sort_order: number;
};

type Church = {
  id: string;
  name: string;
};

// ------------------------------------------------------------
// HELPERS
// ------------------------------------------------------------
function unwrapList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (
    typeof data === "object" &&
    data !== null &&
    "results" in data &&
    Array.isArray((data as { results?: unknown }).results)
  ) {
    return (data as { results: T[] }).results;
  }
  return [];
}

function getErrorMessage(error: unknown, fallback: string): string {
  const detail = (error as { response?: { data?: { detail?: unknown } } })
    ?.response?.data?.detail;
  return typeof detail === "string" ? detail : fallback;
}

// ------------------------------------------------------------
// COMPONENT
// ------------------------------------------------------------
export default function BudgetNew() {
  const nav = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const mchungaji = isMchungaji(user);

  const [churches, setChurches] = useState<Church[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);

  // AUTO: Mchungaji → la kwanza la mtaa wake
  //       Wengine → user.church
  const [churchId, setChurchId] = useState<string>("");
  const [year, setYear] = useState<string>(
    String(new Date().getFullYear() + 1)
  );
  const [values, setValues] = useState<Record<string, number>>({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  // ------------------------------------------------------------
  // LOAD churches + departments
  // ------------------------------------------------------------
  useEffect(() => {
    if (authLoading || !user) return;

    (async () => {
      setLoading(true);
      setErr("");
      try {
        const churchParams = getChurchFilterParams(user);
        const [cRes, dRes] = await Promise.all([
          api.get("/churches/", { params: churchParams }),
          api.get("/departments/"),
        ]);

        const cs = unwrapList<Church>(cRes.data);
        const ds = unwrapList<Department>(dRes.data);

        setChurches(cs);
        setDepartments(ds);

        // AUTO-SELECT
        if (cs.length > 0) {
          if (mchungaji) {
            setChurchId(cs[0].id);
          } else {
            const own = cs.find((c) => c.id === user.church);
            setChurchId(own?.id ?? cs[0].id);
          }
        }
      } catch (error: unknown) {
        setErr(getErrorMessage(error, "Imeshindwa kupakia data."));
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id]);

  // ------------------------------------------------------------
  // LOAD budgets for selected church / year
  // ------------------------------------------------------------
  useEffect(() => {
    if (!churchId) return;
    const numericYear = Number(year);
    if (!Number.isFinite(numericYear) || numericYear < 2000) return;

    (async () => {
      try {
        const bs = await fetchBudgets(churchId, numericYear);
        setBudgets(bs);

        const existing = bs.find((b) => b.year === numericYear);
        if (existing) {
          const map: Record<string, number> = {};
          existing.items.forEach((it: BudgetItem) => {
            map[it.department] = Number(it.amount);
          });
          setValues(map);
        } else {
          setValues({});
        }
      } catch {
        setBudgets([]);
      }
    })();
  }, [churchId, year]);

  const activeDepartments = useMemo(
    () =>
      departments
        .filter((d) => !d.is_auto_sadaka)
        .sort((a, b) => a.sort_order - b.sort_order),
    [departments]
  );

  const existingBudget = useMemo(
    () => budgets.find((b) => b.year === Number(year)),
    [budgets, year]
  );

  // ------------------------------------------------------------
  // SAVE (manual)
  // ------------------------------------------------------------
  const save = async () => {
    if (!churchId) {
      setErr("Chagua kanisa.");
      return;
    }
    const numericYear = Number(year);
    if (!Number.isFinite(numericYear) || numericYear < 2000) {
      setErr("Mwaka si sahihi.");
      return;
    }

    setSaving(true);
    setErr("");
    setOk("");
    try {
      const items = activeDepartments.map((d) => ({
        department: d.id,
        amount: Number(values[d.id] ?? 0),
      }));

      if (existingBudget) {
        await api.patch(`/budgets/${existingBudget.id}/`, { items });
      } else {
        await createBudget({
          church: churchId,
          year: numericYear,
          items,
        });
      }

      setOk("Bajeti imehifadhiwa.");
      setTimeout(() => nav("/budget"), 600);
    } catch (error: unknown) {
      setErr(getErrorMessage(error, "Imeshindwa kuhifadhi bajeti."));
    } finally {
      setSaving(false);
    }
  };

  // ------------------------------------------------------------
  // AUTO-GENERATE from previous year
  // ------------------------------------------------------------
  const autoGenerate = async () => {
    if (!churchId) {
      setErr("Chagua kanisa.");
      return;
    }
    const numericYear = Number(year);
    if (!Number.isFinite(numericYear) || numericYear < 2000) {
      setErr("Mwaka si sahihi.");
      return;
    }

    setGenerating(true);
    setErr("");
    setOk("");
    try {
      const res = await autoGenerateBudget({
        church: churchId,
        year: numericYear,
        adjustment_percent: 0,
        overwrite: Boolean(existingBudget),
        ensure_all_departments: true,
      });

      setOk(
        `Bajeti imetengenezwa kiotomatiki kutoka mwaka ${res.source_year} ` +
          `(${res.created_items} idara).`
      );

      const bs = await fetchBudgets(churchId, numericYear);
      setBudgets(bs);

      const map: Record<string, number> = {};
      res.budget.items.forEach((it: BudgetItem) => {
        map[it.department] = Number(it.amount);
      });
      setValues(map);
    } catch (error: unknown) {
      setErr(
        getErrorMessage(error, "Imeshindwa kutengeneza bajeti kiotomatiki.")
      );
    } finally {
      setGenerating(false);
    }
  };

  // ------------------------------------------------------------
  // LOADING
  // ------------------------------------------------------------
  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia...
      </div>
    );
  }

  // ------------------------------------------------------------
  // RENDER
  // ------------------------------------------------------------
  return (
    <div className="space-y-4">
      <h1 className="page-title">Bajeti Mpya</h1>

      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}
      {ok && (
        <div className="flex items-start gap-2 bg-emerald-50 text-emerald-700 text-sm px-3 py-2 rounded-lg border border-emerald-200">
          <FiCheckCircle size={16} className="mt-0.5 shrink-0" />
          <span>{ok}</span>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        {/* Kanisa — hakuna select, auto-load */}
        <div className="block">
          <span className="text-xs text-slate-500">Kanisa</span>
          <div className="input bg-slate-50 text-slate-700 cursor-not-allowed">
            {churches.find((c) => c.id === churchId)?.name || "—"}
          </div>
        </div>

        <label className="block max-w-[140px]">
          <span className="text-xs text-slate-500">Mwaka</span>
          <input
            className="input"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />
        </label>

        <button
          type="button"
          onClick={autoGenerate}
          disabled={generating}
          className="btn inline-flex items-center gap-1.5"
          title="Nakili bajeti ya mwaka uliopita"
        >
          <FiRefreshCw
            size={14}
            className={generating ? "animate-spin" : ""}
          />
          Tengeneza kiotomatiki
        </button>
      </div>

      <div className="card grid grid-cols-1 md:grid-cols-2 gap-2">
        {activeDepartments.map((d) => (
          <div key={d.id} className="flex items-center gap-2">
            <span className="text-sm flex-1">{d.name}</span>
            <input
              type="number"
              className="input w-32 text-right"
              value={values[d.id] ?? 0}
              onChange={(e) =>
                setValues({ ...values, [d.id]: Number(e.target.value) })
              }
            />
          </div>
        ))}
      </div>

      <button
        className="btn-primary inline-flex items-center gap-1.5"
        onClick={save}
        disabled={saving}
      >
        {saving ? (
          <FiLoader className="animate-spin" size={14} />
        ) : (
          <FiPlus size={14} />
        )}
        Hifadhi Bajeti
      </button>
    </div>
  );
}