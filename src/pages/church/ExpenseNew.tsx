import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiArrowLeft, FiSave, FiLoader, FiAlertCircle,
  FiTrendingDown, FiInfo,
} from "react-icons/fi";
import { api } from "../../lib/api";
import Field from "../../components/Field";
import { todayISO } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Department = {
  id: string;
  name: string;
  description: string;
  is_auto_sadaka: boolean;
  sort_order: number;
};

type Church = {
  id: string;
  name: string;
  code: string;
};

type ExpenseForm = {
  church: string;
  date: string;
  month: string;
  department: string;
  amount: number;
  reason: string;
  requested_by: string;
  approved_by: string;
  voucher_no: string;
  payment_method: "BANK" | "CASH";
};

const emptyForm = (churchId: string, deptId: string): ExpenseForm => ({
  church: churchId,
  date: todayISO(),
  month: todayISO().slice(0, 7),
  department: deptId,
  amount: 0,
  reason: "",
  requested_by: "",
  approved_by: "",
  voucher_no: "",
  payment_method: "CASH",
});

// ============================================================
// MAIN
// ============================================================
export default function ExpenseNew() {
  const nav = useNavigate();

  const [departments, setDepartments] = useState<Department[]>([]);
  const [churches, setChurches] = useState<Church[]>([]);
  const [activeChurchId, setActiveChurchId] = useState<string>(
    () => localStorage.getItem("lcts:activeChurchId") || ""
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [f, setF] = useState<ExpenseForm>(emptyForm("", ""));

  // ============================================================
  // LOAD — departments + churches
  // ============================================================
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setErr("");

      try {
        const [d, c] = await Promise.allSettled([
          api.get("/departments/"),
          api.get("/churches/"),
        ]);

        if (d.status === "fulfilled") {
          const list: Department[] = Array.isArray(d.value.data)
            ? d.value.data
            : d.value.data?.results || [];
          setDepartments(list);

          // Set default department
          const firstManual = list.find((x) => !x.is_auto_sadaka);
          if (firstManual && !f.department) {
            setF((prev) => ({ ...prev, department: firstManual.id }));
          }
        }

        if (c.status === "fulfilled") {
          const list: Church[] = Array.isArray(c.value.data)
            ? c.value.data
            : c.value.data?.results || [];
          setChurches(list);

          // Set default church
          const chId =
            activeChurchId || list[0]?.id || "";
          if (chId) {
            setActiveChurchId(chId);
            setF((prev) => ({ ...prev, church: chId }));
          }
        }
      } catch (e: any) {
        setErr(
          e?.response?.data?.detail ||
            "Imeshindwa kupakia data. Angalia muunganisho."
        );
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================================================
  // HELPERS
  // ============================================================
  const set = <K extends keyof ExpenseForm>(k: K, v: ExpenseForm[K]) =>
    setF((prev) => ({ ...prev, [k]: v }));

  const activeChurch = churches.find((x) => x.id === f.church);

  const manualDepartments = departments.filter((d) => !d.is_auto_sadaka);

  // ============================================================
  // SAVE
  // ============================================================
  const save = async () => {
    setErr("");

    if (!f.church) return setErr("Chagua kanisa.");
    if (!f.department) return setErr("Chagua idara.");
    if (!f.date) return setErr("Weka tarehe.");
    if (!f.amount || f.amount <= 0) return setErr("Weka kiasi zaidi ya 0.");
    if (!f.reason.trim()) return setErr("Weka sababu ya matumizi.");

    setSaving(true);

    const payload = {
      church: f.church,
      date: f.date,
      month: f.date.slice(0, 7),
      department: f.department,
      amount: f.amount,
      reason: f.reason.trim(),
      requested_by: null,
      approved_by: null,
      voucher_no: f.voucher_no.trim(),
      payment_method: f.payment_method,
    };

    try {
      await api.post("/expenses/", payload);
      nav("/church/expenses");
    } catch (e: any) {
      const detail =
        e?.response?.data?.detail ||
        JSON.stringify(e?.response?.data) ||
        "Imeshindwa kuhifadhi matumizi.";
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
    <div className="space-y-4 max-w-2xl">
      {/* BREADCRUMB */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/church/expenses" className="inline-flex items-center gap-1 hover:text-brand-600">
          <FiArrowLeft size={14} /> Matumizi
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-700 font-medium">Matumizi Mapya</span>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
          <FiTrendingDown size={22} />
        </div>
        <div>
          <h1 className="page-title mb-0">Matumizi Mapya</h1>
          <p className="text-sm text-slate-500">
            {activeChurch ? activeChurch.name : "Chagua kanisa"}
          </p>
        </div>
      </div>

      {/* ERROR */}
      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* INFO */}
      <div className="flex items-start gap-2 bg-brand-50 text-brand-800 text-sm px-3 py-2 rounded-lg border border-brand-200">
        <FiInfo size={16} className="mt-0.5 shrink-0" />
        <span>
          Matumizi yatahifadhiwa kwenye kanisa lililochaguliwa. Idara ya
          "Sadaka 50%" haiwezi kuchaguliwa kwa sababu ni auto.
        </span>
      </div>

      {/* FORM */}
      <div className="card grid grid-cols-1 md:grid-cols-2 gap-3">
        <Field label="Kanisa *">
          <select
            className="input"
            value={f.church}
            onChange={(e) => set("church", e.target.value)}
          >
            <option value="">— Chagua Kanisa —</option>
            {churches.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.code})
              </option>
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

        <Field label="Idara *">
          <select
            className="input"
            value={f.department}
            onChange={(e) => set("department", e.target.value)}
          >
            <option value="">— Chagua Idara —</option>
            {manualDepartments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Kiasi (TZS) *">
          <input
            type="number"
            className="input"
            value={f.amount || ""}
            onChange={(e) => set("amount", Number(e.target.value))}
            placeholder="0"
          />
        </Field>

        <Field label="Vocha / Risiti">
          <input
            className="input"
            value={f.voucher_no}
            onChange={(e) => set("voucher_no", e.target.value)}
            placeholder="VOC-001"
          />
        </Field>

        <Field label="Njia">
          <select
            className="input"
            value={f.payment_method}
            onChange={(e) => set("payment_method", e.target.value as "BANK" | "CASH")}
          >
            <option value="CASH">Cash</option>
            <option value="BANK">Bank</option>
          </select>
        </Field>

        <div className="md:col-span-2">
          <Field label="Sababu *">
            <input
              className="input"
              value={f.reason}
              onChange={(e) => set("reason", e.target.value)}
              placeholder="Mfano: Kununua sare za kwaya"
            />
          </Field>
        </div>
      </div>

      {/* ACTIONS */}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => nav("/church/expenses")}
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
              <FiSave size={16} /> Hifadhi Matumizi
            </>
          )}
        </button>
      </div>
    </div>
  );
}