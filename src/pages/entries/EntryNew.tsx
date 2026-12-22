import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiArrowLeft, FiSave, FiLoader, FiAlertCircle, FiInfo,
  FiBook, FiPlus, FiX, FiUser, FiEye,
} from "react-icons/fi";
import { api } from "../../lib/api";
import Field from "../../components/Field";
import { money, todayISO } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Church = { id: string; name: string; code: string };
type Department = {
  id: string; name: string; description: string; is_auto_sadaka: boolean;
};

type SpecialOffering = { name: string; amount: number; bucket: "SEC" | "LOCAL" };

type EntryForm = {
  church: string;
  date: string;
  month: string;
  sabbath_number: number;
  area: string;
  report_date: string;

  tithe: number;
  sadaka_58_sec: number;
  camps_sec: number;

  sadaka_42_local: number;
  majengo_local: number;
  camps_local: number;

  salio_pungufu_zidio: number;
  bank_name: string;
  deposited: boolean;

  receipt_no: string;
  special_offerings: SpecialOffering[];
  dept_incomes: Record<string, number>;

  mhazini_name: string;
  mzee_kanisa_name: string;
  mchungaji_mtaa_name: string;
};

const emptyForm = (churchId: string): EntryForm => ({
  church: churchId,
  date: todayISO(),
  month: todayISO().slice(0, 7),
  sabbath_number: 1,
  area: "",
  report_date: todayISO(),
  tithe: 0,
  sadaka_58_sec: 0,
  camps_sec: 0,
  sadaka_42_local: 0,
  majengo_local: 0,
  camps_local: 0,
  salio_pungufu_zidio: 0,
  bank_name: "",
  deposited: false,
  receipt_no: "",
  special_offerings: [],
  dept_incomes: {},
  mhazini_name: "",
  mzee_kanisa_name: "",
  mchungaji_mtaa_name: "",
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

  // ---------------- LOAD ----------------
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setErr("");
      const [c, d] = await Promise.allSettled([
        api.get("/churches/"),
        api.get("/departments/"),
      ]);

      const warns: string[] = [];

      if (c.status === "fulfilled") {
        const list: Church[] = Array.isArray(c.value.data)
          ? c.value.data : c.value.data?.results || [];
        setChurches(list);
        const chId = activeChurchId || list[0]?.id || "";
        if (chId) {
          setActiveChurchId(chId);
          setF((p) => ({ ...p, church: chId }));
        }
      } else warns.push("Makanisa hayakupatikana.");

      if (d.status === "fulfilled") {
        const list: Department[] = Array.isArray(d.value.data)
          ? d.value.data : d.value.data?.results || [];
        setDepartments(list);
      } else warns.push("Idara hazikupatikana.");

      if (warns.length) setWarnings(warns);
      setLoading(false);
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------------- HELPERS ----------------
  const set = <K extends keyof EntryForm>(k: K, v: EntryForm[K]) =>
    setF((prev) => ({ ...prev, [k]: v }));

  const activeChurch = churches.find((c) => c.id === f.church);
  const manualDepts = departments.filter((d) => !d.is_auto_sadaka);

  const addSpecial = (bucket: "SEC" | "LOCAL") =>
    set("special_offerings", [
      ...f.special_offerings,
      { name: "", amount: 0, bucket },
    ]);

  const updateSpecial = (i: number, key: keyof SpecialOffering, value: any) => {
    const next = [...f.special_offerings];
    next[i] = { ...next[i], [key]: value };
    set("special_offerings", next);
  };

  const removeSpecial = (i: number) =>
    set("special_offerings", f.special_offerings.filter((_, j) => j !== i));

  const setDeptIncome = (deptId: string, value: number) =>
    set("dept_incomes", { ...f.dept_incomes, [deptId]: value });

  // ---------------- LIVE TOTALS ----------------
  const secSpecialsTotal = f.special_offerings
    .filter((s) => s.bucket === "SEC")
    .reduce((sum, s) => sum + (s.amount || 0), 0);

  const localSpecialsTotal = f.special_offerings
    .filter((s) => s.bucket === "LOCAL")
    .reduce((sum, s) => sum + (s.amount || 0), 0);

  const deptTotal = Object.values(f.dept_incomes).reduce(
    (sum, v) => sum + (v || 0), 0
  );

  const jumlaAmana = f.tithe + f.sadaka_58_sec + f.camps_sec + secSpecialsTotal;
  const jumlaKanisa =
    f.sadaka_42_local + f.majengo_local + f.camps_local +
    localSpecialsTotal + deptTotal;
  const jumlaYote = jumlaAmana + jumlaKanisa;

  // ---------------- SAVE ----------------
  // gotoPreview = true  → baada ya kuhifadhi, nenda /entries/:id/report
  // gotoPreview = false → nenda /entries
  const save = async (gotoPreview: boolean) => {
    setErr("");
    if (!f.church) return setErr("Chagua kanisa.");
    if (!f.date) return setErr("Weka tarehe.");
    if (!f.sabbath_number) return setErr("Chagua Sabato.");

    setSaving(true);

    const payload: any = {
      church: f.church,
      date: f.date,
      month: f.date.slice(0, 7),
      sabbath_number: f.sabbath_number,
      area: f.area.trim(),
      report_date: f.report_date || f.date,
      tithe: f.tithe,
      sadaka_58_sec: f.sadaka_58_sec,
      camps_sec: f.camps_sec,
      sadaka_42_local: f.sadaka_42_local,
      majengo_local: f.majengo_local,
      camps_local: f.camps_local,
      salio_pungufu_zidio: f.salio_pungufu_zidio,
      bank_name: f.bank_name.trim(),
      deposited: f.deposited,
      receipt_no: f.receipt_no.trim(),
      special_offerings: f.special_offerings
        .filter((s) => s.name.trim() && s.amount > 0)
        .map((s) => ({ name: s.name.trim(), amount: s.amount, bucket: s.bucket })),
      dept_incomes: Object.entries(f.dept_incomes)
        .filter(([, v]) => v > 0)
        .map(([department, amount]) => ({ department, amount })),
      mhazini_name: f.mhazini_name.trim(),
      mzee_kanisa_name: f.mzee_kanisa_name.trim(),
      mchungaji_mtaa_name: f.mchungaji_mtaa_name.trim(),
    };

    try {
      const res = await api.post("/entries/", payload);
      const createdId = res?.data?.id;

      if (gotoPreview && createdId) {
        // 🔥 Nenda kwenye PREVIEW ya taarifa
        nav(`/entries/${createdId}/report`);
      } else {
        nav("/entries");
      }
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

  // ---------------- LOADING ----------------
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia fomu...
      </div>
    );
  }

  // ---------------- RENDER ----------------
  return (
    <div className="space-y-4 max-w-4xl">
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
          <h1 className="page-title mb-0">Taarifa ya Mhazini wa Kanisa</h1>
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

      {/* HEADER YA FOMU */}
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

        <Field label="Tarehe ya Matoleo *">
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
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>Sabato ya {n}</option>
            ))}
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

        <Field label="MTAK (eneo)">
          <input
            className="input"
            value={f.area}
            onChange={(e) => set("area", e.target.value)}
            placeholder="MTAK LOEMBE"
          />
        </Field>

        <Field label="Tarehe ya Taarifa">
          <input
            type="date"
            className="input"
            value={f.report_date}
            onChange={(e) => set("report_date", e.target.value)}
          />
        </Field>
      </div>

      {/* ============================================================
          A: PESA YA AMANA (JIMBO) → SEC
         ============================================================ */}
      <div className="card border-brand-200 bg-brand-50/40">
        <h2 className="text-sm font-bold text-brand-800 mb-3">
          A: PESA YA AMANA (JIMBO)
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Field label="Zaka (100%)">
            <input
              type="number"
              className="input"
              value={f.tithe || ""}
              onChange={(e) => set("tithe", Number(e.target.value))}
            />
          </Field>

          <Field label="58% Sadaka (SEC)">
            <input
              type="number"
              className="input"
              value={f.sadaka_58_sec || ""}
              onChange={(e) => set("sadaka_58_sec", Number(e.target.value))}
            />
          </Field>

          <Field label="Sadaka ya Makambi (SEC)">
            <input
              type="number"
              className="input"
              value={f.camps_sec || ""}
              onChange={(e) => set("camps_sec", Number(e.target.value))}
            />
          </Field>
        </div>

        {/* SEC Special Offerings */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-xs font-semibold text-brand-800">
              Sadaka Nyinginezo (SEC)
            </div>
            <button
              type="button"
              className="btn inline-flex items-center gap-1 text-xs"
              onClick={() => addSpecial("SEC")}
            >
              <FiPlus size={12} /> Ongeza
            </button>
          </div>

          {f.special_offerings.filter((s) => s.bucket === "SEC").length === 0 ? (
            <div className="text-xs text-slate-500 py-2">
              Hakuna sadaka maalum za SEC bado.
            </div>
          ) : (
            f.special_offerings.map((s, i) =>
              s.bucket === "SEC" ? (
                <div key={i} className="flex gap-2 mb-1">
                  <input
                    className="input flex-1"
                    placeholder="Jina (mfano: SEC Majengo)"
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
              ) : null
            )
          )}
        </div>

        {/* Jumla A */}
        <div className="mt-3 pt-3 border-t border-brand-200 flex justify-between text-sm">
          <span className="font-semibold text-brand-900">JUMLA (Amana)</span>
          <span className="font-bold text-brand-900">{money(jumlaAmana)}</span>
        </div>
      </div>

      {/* ============================================================
          B: PESA YA KANISA
         ============================================================ */}
      <div className="card border-emerald-200 bg-emerald-50/40">
        <h2 className="text-sm font-bold text-emerald-800 mb-3">
          B: PESA YA KANISA
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Field label="42% Sadaka (Kanisa)">
            <input
              type="number"
              className="input"
              value={f.sadaka_42_local || ""}
              onChange={(e) => set("sadaka_42_local", Number(e.target.value))}
            />
          </Field>

          <Field label="Majengo">
            <input
              type="number"
              className="input"
              value={f.majengo_local || ""}
              onChange={(e) => set("majengo_local", Number(e.target.value))}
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

        {/* LOCAL Special Offerings */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-xs font-semibold text-emerald-800">
              Sadaka Maalum za Kanisa
            </div>
            <button
              type="button"
              className="btn inline-flex items-center gap-1 text-xs"
              onClick={() => addSpecial("LOCAL")}
            >
              <FiPlus size={12} /> Ongeza
            </button>
          </div>

          {f.special_offerings.filter((s) => s.bucket === "LOCAL").length === 0 ? (
            <div className="text-xs text-slate-500 py-2">
              Hakuna sadaka maalum za kanisa bado.
            </div>
          ) : (
            f.special_offerings.map((s, i) =>
              s.bucket === "LOCAL" ? (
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
              ) : null
            )
          )}
        </div>

        {/* Mapato kwa idara */}
        <div className="mt-4">
          <div className="text-xs font-semibold text-emerald-800 mb-2">
            Mapato kwa Akaunti za Kanisa (Vijana, Shemasi, Huduma, BK...)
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

        {/* Jumla B */}
        <div className="mt-3 pt-3 border-t border-emerald-200 flex justify-between text-sm">
          <span className="font-semibold text-emerald-900">JUMLA (Kanisa)</span>
          <span className="font-bold text-emerald-900">{money(jumlaKanisa)}</span>
        </div>
      </div>

      {/* ============================================================
          C: SALIO / BENKI
         ============================================================ */}
      <div className="card">
        <h2 className="text-sm font-bold text-slate-800 mb-3">
          C: JUMLA KUU NA SALIO
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
          <div className="bg-brand-50 rounded-lg p-3 border border-brand-200">
            <div className="text-xs text-brand-700">JUMLA KUU (A + B)</div>
            <div className="text-xl font-bold text-brand-900 mt-1">
              {money(jumlaYote)}
            </div>
          </div>

          <Field label="Salio Pungufu / Zidio">
            <input
              type="number"
              className="input"
              value={f.salio_pungufu_zidio || ""}
              onChange={(e) => set("salio_pungufu_zidio", Number(e.target.value))}
            />
          </Field>

          <Field label="Benki iliyopokelewa">
            <input
              className="input"
              value={f.bank_name}
              onChange={(e) => set("bank_name", e.target.value)}
              placeholder="CRDB"
            />
          </Field>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={f.deposited}
            onChange={(e) => set("deposited", e.target.checked)}
          />
          Pesa iliyotumwa Jimbo (Amana)
        </label>
      </div>

      {/* ============================================================
          SAHIHI
         ============================================================ */}
      <div className="card">
        <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
          <FiUser size={16} /> Sahihi za Fomu
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Field label="Mhazini wa Kanisa">
            <input
              className="input"
              value={f.mhazini_name}
              onChange={(e) => set("mhazini_name", e.target.value)}
              placeholder="ZILPA DANIEL"
            />
          </Field>

          <Field label="Mzee wa Kanisa">
            <input
              className="input"
              value={f.mzee_kanisa_name}
              onChange={(e) => set("mzee_kanisa_name", e.target.value)}
            />
          </Field>

          <Field label="Mchungaji wa Mtaa">
            <input
              className="input"
              value={f.mchungaji_mtaa_name}
              onChange={(e) => set("mchungaji_mtaa_name", e.target.value)}
              placeholder="PAUL NKIMBO"
            />
          </Field>
        </div>
      </div>

      {/* ACTIONS */}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={() => nav("/entries")} className="btn">
          Ghairi
        </button>

        {/* Hifadhi tu (bila preview) */}
        <button
          type="button"
          onClick={() => save(false)}
          disabled={saving}
          className="btn inline-flex items-center gap-2 disabled:opacity-50"
        >
          {saving ? (
            <>
              <FiLoader className="animate-spin" size={16} /> Inahifadhi...
            </>
          ) : (
            <>
              <FiSave size={16} /> Hifadhi
            </>
          )}
        </button>

        {/* Hifadhi & Preview → inaenda /entries/:id/report */}
        <button
          type="button"
          onClick={() => save(true)}
          disabled={saving}
          className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
        >
          {saving ? (
            <>
              <FiLoader className="animate-spin" size={16} /> Inahifadhi...
            </>
          ) : (
            <>
              <FiEye size={16} /> Hifadhi &amp; Preview
            </>
          )}
        </button>
      </div>
    </div>
  );
}