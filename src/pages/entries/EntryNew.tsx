import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiArrowLeft, FiSave, FiLoader, FiAlertCircle, FiInfo,
  FiBook, FiPlus, FiX,
} from "react-icons/fi";
import { api } from "../../lib/api";
import Field from "../../components/Field";
import { money, todayISO } from "../../lib/format";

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
  description: string;
  is_auto_sadaka: boolean;
};

type SpecialOffering = {
  name: string;
  amount: number;
};

type EntryForm = {
  church: string;
  date: string;
  month: string;
  sabbath_number: number;
  tithe: number;
  sadaka_total: number;
  camps_sec: number;
  camps_local: number;
  receipt_no: string;
  entered_by: string | null;
  special_offerings: SpecialOffering[];
  dept_incomes: Record<string, number>;
};

// ============================================================
// EMPTY FORM
// ============================================================
const emptyForm = (churchId: string): EntryForm => ({
  church: churchId,
  date: todayISO(),
  month: todayISO().slice(0, 7),
  sabbath_number: 1,
  tithe: 0,
  sadaka_total: 0,
  camps_sec: 0,
  camps_local: 0,
  receipt_no: "",
  entered_by: null,
  special_offerings: [],
  dept_incomes: {},
});

// ============================================================
// MAIN
// ============================================================
export default function EntryNew() {
  const nav = useNavigate();

  const [churches, setChurches] = useState<Church[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );

  const [f, setF] = useState<EntryForm>(emptyForm(activeChurchId));

  // ============================================================
  // LOAD — churches + departments
  // ============================================================
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setErr("");
      setWarnings([]);

      const [c, d] = await Promise.allSettled([
        api.get("/churches/"),
        api.get("/departments/"),
      ]);

      const warns: string[] = [];

      if (c.status === "fulfilled") {
        const list: Church[] = Array.isArray(c.value.data)
          ? c.value.data
          : c.value.data?.results || [];
        setChurches(list);

        const chId = activeChurchId || list[0]?.id || "";
        if (chId) {
          setActiveChurchId(chId);
          setF((prev) => ({ ...prev, church: chId }));
        }
      } else {
        setChurches([]);
        warns.push("Makanisa hayakupatikana.");
      }

      if (d.status === "fulfilled") {
        const list: Department[] = Array.isArray(d.value.data)
          ? d.value.data
          : d.value.data?.results || [];
        setDepartments(list);
      } else {
        setDepartments([]);
        warns.push("Idara hazikupatikana.");
      }

      if (warns.length) setWarnings(warns);
      setLoading(false);
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================================================
  // HELPERS
  // ============================================================
  const set = <K extends keyof EntryForm>(k: K, v: EntryForm[K]) =>
    setF((prev) => ({ ...prev, [k]: v }));

  const activeChurch = churches.find((c) => c.id === f.church);
  const manualDepts = departments.filter((d) => !d.is_auto_sadaka);

  // ============================================================
  // SPECIAL OFFERINGS
  // ============================================================
  const addSpecial = () =>
    set("special_offerings", [...f.special_offerings, { name: "", amount: 0 }]);

  const updateSpecial = (i: number, key: keyof SpecialOffering, value: any) => {
    const next = [...f.special_offerings];
    next[i] = { ...next[i], [key]: value };
    set("special_offerings", next);
  };

  const removeSpecial = (i: number) => {
    set(
      "special_offerings",
      f.special_offerings.filter((_, j) => j !== i)
    );
  };

  // ============================================================
  // DEPT INCOMES
  // ============================================================
  const setDeptIncome = (deptId: string, value: number) => {
    set("dept_incomes", { ...f.dept_incomes, [deptId]: value });
  };

  // ============================================================
  // SAVE
  // ============================================================
  const save = async () => {
    setErr("");

    if (!f.church) return setErr("Chagua kanisa.");
    if (!f.date) return setErr("Weka tarehe.");
    if (!f.sabbath_number) return setErr("Chagua Sabato.");
    if (f.tithe < 0 || f.sadaka_total < 0) return setErr("Kiasi hakiwezi kuwa hasi.");

    setSaving(true);

    // Jenga payload
    const payload: any = {
      church: f.church,
      date: f.date,
      month: f.date.slice(0, 7),
      sabbath_number: f.sabbath_number,
      tithe: f.tithe,
      sadaka_total: f.sadaka_total,
      camps_sec: f.camps_sec,
      camps_local: f.camps_local,
      receipt_no: f.receipt_no.trim(),
      special_offerings: f.special_offerings
        .filter((s) => s.name.trim() && s.amount > 0)
        .map((s) => ({ name: s.name.trim(), amount: s.amount })),
      dept_incomes: Object.entries(f.dept_incomes)
        .filter(([, v]) => v > 0)
        .map(([department, amount]) => ({ department, amount })),
    };

    if (f.entered_by) payload.entered_by = f.entered_by;

    try {
      await api.post("/entries/", payload);
      nav("/entries");
    } catch (e: any) {
      const detail =
        e?.response?.data?.detail ||
        JSON.stringify(e?.response?.data) ||
        "Imeshindwa kuhifadhi ingizo.";
      setErr(detail);
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // LOADING
  // ============================================================
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia fomu...
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-4 max-w-3xl">
      {/* BREADCRUMB */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/entries" className="inline-flex items-center gap-1 hover:text-brand-600">
          <FiArrowLeft size={14} /> Maingizo
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-700 font-medium">Ingizo Jipya</span>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
          <FiBook size={22} />
        </div>
        <div>
          <h1 className="page-title mb-0">Ingizo Jipya la Sabato</h1>
          <p className="text-sm text-slate-500">
            {activeChurch?.name || "Chagua kanisa"}
          </p>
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

      {/* FORM */}
      <div className="card grid grid-cols-2 md:grid-cols-4 gap-3">
        <Field label="Kanisa *">
          <select
            className="input"
            value={f.church}
            onChange={(e) => {
              set("church", e.target.value);
              setActiveChurchId(e.target.value);
              localStorage.setItem("lcts:activeChurchId", e.target.value);
            }}
          >
            <option value="">— Chagua Kanisa -</option>
            {churches.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
            ))}
          </select>
        </Field>

        <Field label="Tarehe *">
          <input
            type="date"
            className="input"
            value={f.date}
            onChange={(e) => {
              set("date", e.target.value);
              set("month", e.target.value.slice(0, 7));
            }}
          />
        </Field>

        <Field label="Sabato ya Mwezi">
  <select
    className="input"
    value={f.sabbath_number}
    onChange={(e) => setF({ ...f, sabbath_number: Number(e.target.value) })}
  >
    <option value={1}>Sabato ya 1</option>
    <option value={2}>Sabato ya 2</option>
    <option value={3}>Sabato ya 3</option>
    <option value={4}>Sabato ya 4</option>
    <option value={5}>Sabato ya 5</option>
  </select>
</Field>

        <Field label="Risiti">
          <input
            className="input"
            value={f.receipt_no}
            onChange={(e) => set("receipt_no", e.target.value)}
            placeholder="RIS-001"
          />
        </Field>

        <Field label="Zaka (100% SEC)">
          <input
            type="number"
            className="input"
            value={f.tithe || ""}
            onChange={(e) => set("tithe", Number(e.target.value))}
          />
        </Field>

        <Field label="Sadaka Jumla (50/50)">
          <input
            type="number"
            className="input"
            value={f.sadaka_total || ""}
            onChange={(e) => set("sadaka_total", Number(e.target.value))}
          />
        </Field>

        <Field label="Makambi (SEC)">
          <input
            type="number"
            className="input"
            value={f.camps_sec || ""}
            onChange={(e) => set("camps_sec", Number(e.target.value))}
          />
        </Field>

        <Field label="Makambi (Local)">
          <input
            type="number"
            className="input"
            value={f.camps_local || ""}
            onChange={(e) => set("camps_local", Number(e.target.value))}
          />
        </Field>
      </div>

      {/* SADAKA 50/50 */}
      <div className="card bg-brand-50 border-brand-200">
        <div className="text-sm mb-2 font-medium text-brand-900">
          Mgawanyo wa Sadaka (auto)
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-xs text-slate-600">SEC (50%)</div>
            <div className="text-lg font-bold text-brand-700">
              {money(f.sadaka_total * 0.5)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-600">Kanisa (50%)</div>
            <div className="text-lg font-bold text-emerald-700">
              {money(f.sadaka_total * 0.5)}
            </div>
          </div>
        </div>
      </div>

      {/* SPECIAL OFFERINGS */}
      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <div className="text-sm font-medium">Sadaka Maalum (SEC)</div>
          <button
            type="button"
            className="btn inline-flex items-center gap-1 text-xs"
            onClick={addSpecial}
          >
            <FiPlus size={12} /> Ongeza
          </button>
        </div>

        {f.special_offerings.length === 0 ? (
          <div className="text-xs text-slate-500 py-2">
            Hakuna sadaka maalum bado. Bonyeza "Ongeza".
          </div>
        ) : (
          f.special_offerings.map((s, i) => (
            <div key={i} className="flex gap-2 mb-1">
              <input
                className="input flex-1"
                placeholder="Jina (mfano: Shukrani)"
                value={s.name}
                onChange={(e) => updateSpecial(i, "name", e.target.value)}
              />
              <input
                className="input w-32"
                type="number"
                placeholder="Kiasi"
                value={s.amount || ""}
                onChange={(e) => updateSpecial(i, "amount", Number(e.target.value))}
              />
              <button
                type="button"
                className="btn-danger inline-flex items-center gap-1 text-xs"
                onClick={() => removeSpecial(i)}
              >
                <FiX size={12} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* DEPT INCOMES */}
      <div className="card">
        <div className="text-sm mb-2 font-medium">Mapato kwa Akaunti (21)</div>
        <div className="text-xs text-slate-500 mb-2">
          Weka kiasi kwa idara zilizopata mapato. Acha tupu kwa zisizo na mapato.
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {manualDepts.map((a) => (
            <div key={a.id} className="flex items-center gap-2">
              <span className="text-xs flex-1 text-slate-700">{a.name}</span>
              <input
                type="number"
                className="input w-28"
                value={f.dept_incomes[a.id] || ""}
                onChange={(e) => setDeptIncome(a.id, Number(e.target.value))}
                placeholder="0"
              />
            </div>
          ))}
        </div>
      </div>

      {/* ACTIONS */}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => nav("/entries")}
          className="btn"
        >
          Ghairi
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
        >
          {saving ? (
            <>
              <FiLoader className="animate-spin" size={16} /> Inahifadhi...
            </>
          ) : (
            <>
              <FiSave size={16} /> Hifadhi Ingizo
            </>
          )}
        </button>
      </div>
    </div>
  );
}