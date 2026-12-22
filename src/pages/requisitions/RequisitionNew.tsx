import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiArrowLeft, FiSave, FiLoader, FiAlertCircle, FiInfo,
  FiClipboard, FiPaperclip, FiLock,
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

type Me = {
  id: string;
  username: string;
  role?: string;
  church?: string | null;
  church_name?: string | null;
  is_superuser?: boolean;
};

type Attachments = {
  signed_form: boolean;
  quotations: boolean;
  invoice: boolean;
  photo_or_letter: boolean;
  board_minutes: boolean;
};

type RequisitionForm = {
  church: string;
  date: string;
  department: string;
  requested_by: string;
  amount: number;
  reason: string;
  needed_by: string;
  attachments: Attachments;
};

const PASTOR_ROLES = new Set(["pastor", "mchungaji", "admin", "superadmin"]);

function isPastorOrAdmin(me: Me | null): boolean {
  if (!me) return false;
  if (me.is_superuser) return true;
  return !!me.role && PASTOR_ROLES.has(me.role);
}

// ============================================================
// EMPTY FORM
// ============================================================
const emptyForm = (churchId: string): RequisitionForm => ({
  church: churchId,
  date: todayISO(),
  department: "",
  requested_by: "",
  amount: 0,
  reason: "",
  needed_by: "",
  attachments: {
    signed_form: false,
    quotations: false,
    invoice: false,
    photo_or_letter: false,
    board_minutes: false,
  },
});

// ============================================================
// MAIN
// ============================================================
export default function RequisitionNew() {
  const nav = useNavigate();

  const [me, setMe] = useState<Me | null>(null);
  const [meLoaded, setMeLoaded] = useState(false);

  const [churches, setChurches] = useState<Church[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [f, setF] = useState<RequisitionForm>(emptyForm(""));

  const pastor = isPastorOrAdmin(me);

  // ============================================================
  // LOAD ME
  // ============================================================
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get("/auth/me/");
        if (cancelled) return;
        setMe(data as Me);
      } catch {
        if (cancelled) return;
        setMe(null);
      } finally {
        if (!cancelled) setMeLoaded(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // ============================================================
  // LOAD DATA
  // ============================================================
  useEffect(() => {
    if (!meLoaded) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setErr("");
      setWarnings([]);

      const churchesUrl = isPastorOrAdmin(me) ? "/churches/" : "/churches/?mine=1";

      const [c, d] = await Promise.allSettled([
        api.get(churchesUrl),
        api.get("/departments/"),
      ]);

      if (cancelled) return;

      const warns: string[] = [];

      if (c.status === "fulfilled") {
        const list: Church[] = Array.isArray(c.value.data)
          ? c.value.data
          : c.value.data?.results || [];
        setChurches(list);

        // Church ya mtumiaji:
        // - Mchungaji: activeChurchId (localStorage) au ya kwanza
        // - Wengine: me.church (lazima)
        let chId = "";
        if (isPastorOrAdmin(me)) {
          const stored = localStorage.getItem("lcts:activeChurchId") || "";
          chId = stored || list[0]?.id || "";
        } else {
          chId = me?.church || list[0]?.id || "";
        }

        if (chId) {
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
        const manual = list.filter((x) => !x.is_auto_sadaka);
        setDepartments(list);

        if (manual.length > 0) {
          setF((prev) => ({ ...prev, department: prev.department || manual[0].id }));
        }
      } else {
        setDepartments([]);
        warns.push("Idara hazikupatikana.");
      }

      if (warns.length) setWarnings(warns);
      setLoading(false);
    };
    load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meLoaded, me]);

  // ============================================================
  // HELPERS
  // ============================================================
  const set = <K extends keyof RequisitionForm>(k: K, v: RequisitionForm[K]) =>
    setF((prev) => ({ ...prev, [k]: v }));

  const setAttachment = (k: keyof Attachments, v: boolean) =>
    setF((prev) => ({
      ...prev,
      attachments: { ...prev.attachments, [k]: v },
    }));

  const activeChurch = churches.find((c) => c.id === f.church);
  const manualDepts = departments.filter((d) => !d.is_auto_sadaka);
  const needQuotes = f.amount > 200_000;

  // ============================================================
  // SUBMIT
  // ============================================================
  const submit = async () => {
    setErr("");

    if (!f.church) return setErr("Chagua kanisa.");
    if (!f.date) return setErr("Weka tarehe.");
    if (!f.department) return setErr("Chagua idara.");
    if (!f.requested_by.trim()) return setErr("Weka jina la muombaji.");
    if (!f.amount || f.amount <= 0) return setErr("Weka kiasi zaidi ya 0.");
    if (!f.reason.trim()) return setErr("Weka sababu ya ombi.");

    if (!f.attachments.signed_form) return setErr("Fomu yenye sahihi inahitajika.");
    if (needQuotes && !f.attachments.quotations)
      return setErr("Nukuu 3 za bei zinahitajika (kiasi > TZS 200,000).");
    if (!f.attachments.invoice) return setErr("Invoice/Proforma inahitajika.");
    if (!f.attachments.photo_or_letter)
      return setErr("Picha/Barua inahitajika.");

    setSaving(true);

    const payload = {
      church: f.church,
      date: f.date,
      department: f.department,
      requested_by: f.requested_by.trim(),
      amount: f.amount,
      reason: f.reason.trim(),
      needed_by: f.needed_by || null,
      attachments: {
        signed_form: f.attachments.signed_form,
        quotations: f.attachments.quotations,
        invoice: f.attachments.invoice,
        photo_or_letter: f.attachments.photo_or_letter,
        board_minutes: f.attachments.board_minutes,
      },
      status: "INASUBIRI",
    };

    try {
      await api.post("/requisitions/", payload);
      nav("/requisitions");
    } catch (e: any) {
      const detail =
        e?.response?.data?.detail ||
        JSON.stringify(e?.response?.data) ||
        "Imeshindwa kuwasilisha ombi.";
      setErr(detail);
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // LOADING
  // ============================================================
  if (!meLoaded || loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia fomu...
      </div>
    );
  }

  // ============================================================
  // NO CHURCH
  // ============================================================
  if (!pastor && me && !me.church) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-500">
        <FiLock size={40} className="mx-auto mb-2 text-slate-300" />
        <p className="text-sm font-medium text-slate-700">
          Akaunti yako haijaunganishwa na kanisa.
        </p>
        <p className="text-xs mt-1">
          Tafadhali wasiliana na Mchungaji au Admin ili uunganishe na kanisa lako.
        </p>
        <Link to="/requisitions" className="btn mt-4 inline-block">
          Rudi kwenye maombi
        </Link>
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
        <Link to="/requisitions" className="inline-flex items-center gap-1 hover:text-brand-600">
          <FiArrowLeft size={14} /> Maombi
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-700 font-medium">Ombi Jipya</span>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
          <FiClipboard size={22} />
        </div>
        <div>
          <h1 className="page-title mb-0">Ombi Jipya</h1>
          <p className="text-sm text-slate-500">
            {activeChurch?.name || "Chagua kanisa"}
            {!pastor && (
              <span className="ml-2 inline-flex items-center gap-1 text-[11px] text-slate-400">
                <FiLock size={10} /> Kanisa lako tu
              </span>
            )}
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
      <div className="card grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Church: dropdown kwa Mchungaji tu; wengine wanaona jina la kanisa lao */}
        {pastor ? (
          <Field label="Kanisa *">
            <select
              className="input"
              value={f.church}
              onChange={(e) => {
                set("church", e.target.value);
                localStorage.setItem("lcts:activeChurchId", e.target.value);
              }}
            >
              <option value="">— Chagua Kanisa —</option>
              {churches.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <Field label="Kanisa">
            <div className="input bg-slate-50 text-slate-700 flex items-center gap-2 cursor-not-allowed">
              <FiLock size={12} className="text-slate-400" />
              <span>{activeChurch?.name || me?.church_name || "—"}</span>
            </div>
          </Field>
        )}

        <Field label="Tarehe *">
          <input
            type="date"
            className="input"
            value={f.date}
            onChange={(e) => set("date", e.target.value)}
          />
        </Field>

        <Field label="Idara *">
          <select
            className="input"
            value={f.department}
            onChange={(e) => set("department", e.target.value)}
          >
            <option value="">— Chagua Idara —</option>
            {manualDepts.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </Field>

        <Field label="Muombaji *">
          <input
            className="input"
            value={f.requested_by}
            onChange={(e) => set("requested_by", e.target.value)}
            placeholder="Jina la muombaji"
          />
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

        <Field label="Inahitajika lini">
          <input
            type="date"
            className="input"
            value={f.needed_by}
            onChange={(e) => set("needed_by", e.target.value)}
          />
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

      {/* AMOUNT INFO */}
      {f.amount > 0 && (
        <div
          className={`flex items-start gap-2 text-sm px-3 py-2 rounded-lg border ${
            needQuotes
              ? "bg-amber-50 text-amber-800 border-amber-200"
              : "bg-brand-50 text-brand-800 border-brand-200"
          }`}
        >
          <FiInfo size={16} className="mt-0.5 shrink-0" />
          <span>
            Kiasi: <b>{money(f.amount)}</b>.{" "}
            {needQuotes
              ? "Kiasi > TZS 200,000 — Nukuu 3 za bei ni LAZIMA."
              : "Nukuu 3 za bei si lazima."}
          </span>
        </div>
      )}

      {/* ATTACHMENTS */}
      <div className="card space-y-2">
        <div className="flex items-center gap-2 font-medium text-slate-800 mb-1">
          <FiPaperclip size={16} /> Viambatanisho
        </div>
        <p className="text-xs text-slate-500 mb-2">
          Weka alama kwa viambatanisho ulivyoweka.
        </p>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={f.attachments.signed_form}
            onChange={(e) => setAttachment("signed_form", e.target.checked)}
          />
          Fomu iliyojazwa & sahihi *
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={f.attachments.quotations}
            onChange={(e) => setAttachment("quotations", e.target.checked)}
          />
          Nukuu 3 za bei {needQuotes ? "*" : "(si lazima)"}
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={f.attachments.invoice}
            onChange={(e) => setAttachment("invoice", e.target.checked)}
          />
          Invoice / Proforma *
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={f.attachments.photo_or_letter}
            onChange={(e) => setAttachment("photo_or_letter", e.target.checked)}
          />
          Picha / Barua *
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={f.attachments.board_minutes}
            onChange={(e) => setAttachment("board_minutes", e.target.checked)}
          />
          Dakika za Bodi (mradi mkubwa)
        </label>
      </div>

      {/* ACTIONS */}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => nav("/requisitions")}
          className="btn"
        >
          Ghairi
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={saving}
          className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
        >
          {saving ? (
            <>
              <FiLoader className="animate-spin" size={16} /> Inawasilisha...
            </>
          ) : (
            <>
              <FiSave size={16} /> Wasilisha Ombi
            </>
          )}
        </button>
      </div>
    </div>
  );
}