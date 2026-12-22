import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import Field from "../../components/Field";
import {
  FiSave,
  FiLoader,
  FiAlertCircle,
  FiCheckCircle,
  FiRefreshCw,
  FiSettings,
} from "react-icons/fi";

// ============================================================
// TYPES
// ============================================================
type Settings = {
  id?: string;
  mtaaName: string;
  district: string;
  closeDay: number;
  autoSubmitDay: number;
  // fields zingine (kama zipo kwenye backend)
  [key: string]: any;
};

const EMPTY_SETTINGS: Settings = {
  mtaaName: "",
  district: "",
  closeDay: 28,
  autoSubmitDay: 5,
};

// ============================================================
// HELPERS
// ============================================================
function extractList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (
    typeof data === "object" &&
    data !== null &&
    "results" in data &&
    Array.isArray((data as any).results)
  ) {
    return (data as any).results as T[];
  }
  return [];
}

// ============================================================
// MAIN
// ============================================================
export default function SettingsPage() {
  const [s, setS] = useState<Settings>(EMPTY_SETTINGS);
  const [settingsId, setSettingsId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================================
  // LOAD SETTINGS (API)
  // ==========================================================
  const load = async () => {
    setLoading(true);
    setErr("");

    try {
      const res = await api.get("/settings/");
      const list = extractList<Settings>(res.data);

      if (list.length > 0) {
        const first = list[0];
        setS({ ...EMPTY_SETTINGS, ...first });
        setSettingsId(first.id || "");
      } else {
        setS(EMPTY_SETTINGS);
        setSettingsId("");
      }
    } catch (e: any) {
      console.error("[SettingsPage] load error:", e);
      setErr(
        e?.response?.data?.detail ||
          e?.message ||
          "Imeshindwa kupakia settings."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ==========================================================
  // SAVE SETTINGS (API)
  // ==========================================================
  const save = async () => {
    setErr("");
    setSuccess("");
    setSaving(true);

    try {
      const payload = {
        mtaaName: s.mtaaName.trim(),
        district: s.district.trim(),
        closeDay: Number(s.closeDay) || 28,
        autoSubmitDay: Number(s.autoSubmitDay) || 5,
      };

      if (settingsId) {
        // Update
        await api.put(`/settings/${settingsId}/`, payload);
      } else {
        // Create
        const res = await api.post("/settings/", payload);
        if (res.data?.id) {
          setSettingsId(res.data.id);
        }
      }

      setSuccess("Settings zimehifadhiwa.");
    } catch (e: any) {
      console.error("[SettingsPage] save error:", e);
      setErr(
        e?.response?.data?.detail ||
          e?.message ||
          "Imeshindwa kuhifadhi settings."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================================
  // LOADING
  // ==========================================================
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia settings...
      </div>
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================
  return (
    <div className="space-y-4 max-w-2xl">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FiSettings className="text-brand-600" size={22} />
          <h1 className="page-title mb-0">Settings</h1>
        </div>

        <button
          type="button"
          className="btn inline-flex items-center gap-1 text-xs"
          onClick={() => void load()}
          disabled={loading}
        >
          <FiRefreshCw
            size={14}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* ERROR */}
      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* SUCCESS */}
      {success && (
        <div className="flex items-start gap-2 bg-emerald-50 text-emerald-700 text-sm px-3 py-2 rounded-lg border border-emerald-200">
          <FiCheckCircle size={16} className="mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* FORM */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 grid grid-cols-2 gap-3">
        <Field label="Jina la Mtaa">
          <input
            className="input"
            value={s.mtaaName}
            onChange={(e) => setS({ ...s, mtaaName: e.target.value })}
            placeholder="Mtaa wa..."
          />
        </Field>

        <Field label="Conference">
          <input
            className="input"
            value={s.district}
            onChange={(e) => setS({ ...s, district: e.target.value })}
            placeholder=" Conference"
          />
        </Field>

        <Field label="Siku ya Kufunga Mwezi">
          <input
            type="number"
            className="input"
            value={s.closeDay}
            onChange={(e) => setS({ ...s, closeDay: Number(e.target.value) })}
            min={1}
            max={31}
          />
        </Field>

        <Field label="Siku ya Auto-Submit SEC">
          <input
            type="number"
            className="input"
            value={s.autoSubmitDay}
            onChange={(e) =>
              setS({ ...s, autoSubmitDay: Number(e.target.value) })
            }
            min={1}
            max={31}
          />
        </Field>
      </div>

      {/* SAVE BUTTON */}
      <div className="flex justify-end">
        <button
          type="button"
          className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
          onClick={() => void save()}
          disabled={saving}
        >
          {saving ? (
            <>
              <FiLoader className="animate-spin" size={16} />
              Inahifadhi...
            </>
          ) : (
            <>
              <FiSave size={16} />
              Hifadhi Settings
            </>
          )}
        </button>
      </div>
    </div>
  );
}