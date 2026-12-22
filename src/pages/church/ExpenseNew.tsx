import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiArrowLeft, FiSave, FiLoader, FiAlertCircle,
  FiTrendingDown, FiInfo, FiUpload, FiX, FiFileText, FiCreditCard, FiPaperclip, FiEye, FiLock,
} from "react-icons/fi";
import { api } from "../../lib/api";
import Field from "../../components/Field";
import { todayISO } from "../../lib/format";

type Department = { id: string; name: string; is_auto_sadaka: boolean };
type Church = { id: string; name: string; code: string };
type Attachment = { id: string; name: string; data: string; type: string; size: number };

type Me = {
  id: string;
  username: string;
  role?: string;
  church?: string | null;
  church_name?: string | null;
  is_superuser?: boolean;
};

const MAX_MB = 2;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const PASTOR_ROLES = new Set(["pastor", "mchungaji", "admin", "superadmin"]);

function isPastorOrAdmin(me: Me | null): boolean {
  if (!me) return false;
  if (me.is_superuser) return true;
  return !!me.role && PASTOR_ROLES.has(me.role);
}

const emptyForm = () => ({
  church: "",
  date: todayISO(),
  month: todayISO().slice(0, 7),
  department: "",
  amount: 0,
  reason: "",
  requested_by: "",
  approved_by: "",
  voucher_no: "",
  payment_method: "CASH" as "BANK" | "CASH",
  bank_name: "",
  bank_reference: "",
  deposit_date: todayISO(),
  receipt_file: "",
  deposit_slip_file: "",
  attachment_files: [] as Attachment[],
});

export default function ExpenseNew() {
  const nav = useNavigate();

  const [me, setMe] = useState<Me | null>(null);
  const [meLoaded, setMeLoaded] = useState(false);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [churches, setChurches] = useState<Church[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [f, setF] = useState(emptyForm());

  const receiptRef = useRef<HTMLInputElement>(null);
  const slipRef = useRef<HTMLInputElement>(null);
  const attachmentRef = useRef<HTMLInputElement>(null);

  const pastor = isPastorOrAdmin(me);

  // ---------------- LOAD ME ----------------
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

  // ---------------- LOAD DATA ----------------
  useEffect(() => {
    if (!meLoaded) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        // Churches: Mchungaji anaona zote; wengine wanaona yao tu
        const churchesUrl = isPastorOrAdmin(me) ? "/churches/" : "/churches/?mine=1";

        const [d, c] = await Promise.allSettled([
          api.get("/departments/"),
          api.get(churchesUrl),
        ]);

        if (cancelled) return;

        if (d.status === "fulfilled") {
          const list = Array.isArray(d.value.data)
            ? d.value.data
            : d.value.data?.results || [];
          setDepartments(list);
          const first = list.find((x: Department) => !x.is_auto_sadaka);
          if (first) setF((prev) => ({ ...prev, department: first.id }));
        }

        if (c.status === "fulfilled") {
          const list = Array.isArray(c.value.data)
            ? c.value.data
            : c.value.data?.results || [];
          setChurches(list);

          // Church ya mtumiaji:
          // - Mchungaji: activeChurchId au ya kwanza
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
        }
      } catch (e: any) {
        if (cancelled) return;
        setErr(e?.response?.data?.detail || "Imeshindwa kupakia data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [meLoaded, me]);

  const set = <K extends keyof ReturnType<typeof emptyForm>>(k: K, v: any) =>
    setF((prev) => ({ ...prev, [k]: v }));

  const validateFile = (file: File): string | null => {
    if (!ACCEPTED.includes(file.type)) return `Aina ya file haikubaliki. Tumia JPG, PNG, WEBP au PDF.`;
    if (file.size > MAX_MB * 1024 * 1024) return `File ni kubwa mno. Max ${MAX_MB}MB.`;
    return null;
  };

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result as string);
      r.onerror = rej;
      r.readAsDataURL(file);
    });

  const uploadSingle = async (file: File, setter: (v: string) => void) => {
    const error = validateFile(file);
    if (error) return setErr(error);
    const base64 = await fileToBase64(file);
    setter(base64);
    setErr("");
  };

  const uploadAttachments = async (files: FileList) => {
    const newAttachments: Attachment[] = [];
    for (const file of Array.from(files)) {
      const error = validateFile(file);
      if (error) return setErr(error);
      const data = await fileToBase64(file);
      newAttachments.push({
        id: crypto.randomUUID(),
        name: file.name,
        data,
        type: file.type,
        size: file.size,
      });
    }
    set("attachment_files", [...f.attachment_files, ...newAttachments]);
    setErr("");
  };

  const isBank = f.payment_method === "BANK";

  const save = async () => {
    setErr("");
    if (!f.church) return setErr("Chagua kanisa.");
    if (!f.department) return setErr("Chagua idara.");
    if (!f.amount || f.amount <= 0) return setErr("Weka kiasi zaidi ya 0.");
    if (!f.reason.trim()) return setErr("Weka sababu.");
    if (!f.receipt_file) return setErr("Pakia risiti.");
    if (isBank) {
      if (!f.bank_name.trim()) return setErr("Weka jina la benki.");
      if (!f.bank_reference.trim()) return setErr("Weka namba ya muamala.");
      if (!f.deposit_slip_file) return setErr("Pakia bank slip.");
    }

    setSaving(true);

    const payload = {
      church: f.church,
      date: f.date,
      month: f.date.slice(0, 7),
      department: f.department,
      amount: f.amount,
      reason: f.reason.trim(),
      requested_by: f.requested_by.trim(),
      approved_by: f.approved_by.trim(),
      voucher_no: f.voucher_no.trim(),
      payment_method: f.payment_method,
      bank_name: f.bank_name.trim(),
      bank_reference: f.bank_reference.trim(),
      deposit_date: f.deposit_date,
      receipt_file: f.receipt_file,
      deposit_slip_file: f.deposit_slip_file,
      attachment_files: f.attachment_files.map((a) => ({
        name: a.name,
        data: a.data,
        type: a.type,
        size: a.size,
      })),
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

  // ---------------- LOADING ----------------
  if (!meLoaded || loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} /> Inapakia...
      </div>
    );
  }

  // ---------------- NO CHURCH ----------------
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
        <Link to="/church/expenses" className="btn mt-4 inline-block">
          Rudi kwenye matumizi
        </Link>
      </div>
    );
  }

  const manualDepts = departments.filter((d) => !d.is_auto_sadaka);
  const activeChurch = churches.find((c) => c.id === f.church);

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/church/expenses" className="inline-flex items-center gap-1 hover:text-brand-600">
          <FiArrowLeft size={14} /> Matumizi
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-700 font-medium">Matumizi Mapya</span>
      </div>

      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
          <FiTrendingDown size={22} />
        </div>
        <div>
          <h1 className="page-title mb-0">Matumizi Mapya</h1>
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

      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      <div className="flex items-start gap-2 bg-brand-50 text-brand-800 text-sm px-3 py-2 rounded-lg border border-brand-200">
        <FiInfo size={16} className="mt-0.5 shrink-0" />
        <span>
          Files zinahifadhiwa kama <b>base64</b> kwenye database. Risiti ni
          lazima; bank slip ni lazima kama njia ni Benki.
        </span>
      </div>

      {/* Form fields */}
      <div className="card grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Church: dropdown kwa Mchungaji tu; wengine wanaona jina la kanisa lao */}
        {pastor ? (
          <Field label="Kanisa *">
            <select
              className="input"
              value={f.church}
              onChange={(e) => set("church", e.target.value)}
            >
              <option value="">— Chagua —</option>
              {churches.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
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
            <option value="">— Chagua —</option>
            {manualDepts.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </Field>

        <Field label="Kiasi (TZS) *">
          <input
            type="number"
            className="input"
            value={f.amount || ""}
            onChange={(e) => set("amount", Number(e.target.value))}
          />
        </Field>

        <Field label="Vocha">
          <input
            className="input"
            value={f.voucher_no}
            onChange={(e) => set("voucher_no", e.target.value)}
          />
        </Field>

        <Field label="Njia *">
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
            />
          </Field>
        </div>

        <Field label="Aliyeomba">
          <input
            className="input"
            value={f.requested_by}
            onChange={(e) => set("requested_by", e.target.value)}
          />
        </Field>

        <Field label="Aliyeidhinisha">
          <input
            className="input"
            value={f.approved_by}
            onChange={(e) => set("approved_by", e.target.value)}
          />
        </Field>
      </div>

      {/* Bank fields */}
      {isBank && (
        <div className="card space-y-3">
          <div className="flex items-center gap-2">
            <FiCreditCard className="text-brand-600" size={18} />
            <h3 className="font-semibold">Taarifa za Benki</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Field label="Jina la Benki *">
              <input
                className="input"
                value={f.bank_name}
                onChange={(e) => set("bank_name", e.target.value)}
              />
            </Field>
            <Field label="Namba ya Muamala *">
              <input
                className="input"
                value={f.bank_reference}
                onChange={(e) => set("bank_reference", e.target.value)}
              />
            </Field>
            <Field label="Tarehe ya Deposit">
              <input
                type="date"
                className="input"
                value={f.deposit_date}
                onChange={(e) => set("deposit_date", e.target.value)}
              />
            </Field>
          </div>
        </div>
      )}

      {/* Uploads */}
      <div className="card space-y-4">
        <div className="flex items-center gap-2">
          <FiPaperclip className="text-brand-600" size={18} />
          <h3 className="font-semibold">Viambatanisho</h3>
        </div>

        <div>
          <div className="text-xs font-medium mb-1">Risiti *</div>
          {f.receipt_file ? (
            <FilePreview
              data={f.receipt_file}
              name="Risiti"
              onPreview={() => setPreview(f.receipt_file)}
              onRemove={() => set("receipt_file", "")}
            />
          ) : (
            <UploadBox label="Pakia risiti" onClick={() => receiptRef.current?.click()} />
          )}
          <input
            ref={receiptRef}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={(e) =>
              e.target.files?.[0] &&
              uploadSingle(e.target.files[0], (v) => set("receipt_file", v))
            }
          />
        </div>

        {isBank && (
          <div>
            <div className="text-xs font-medium mb-1">Bank Deposit Slip *</div>
            {f.deposit_slip_file ? (
              <FilePreview
                data={f.deposit_slip_file}
                name="Bank Slip"
                onPreview={() => setPreview(f.deposit_slip_file)}
                onRemove={() => set("deposit_slip_file", "")}
              />
            ) : (
              <UploadBox label="Pakia bank slip" onClick={() => slipRef.current?.click()} />
            )}
            <input
              ref={slipRef}
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={(e) =>
                e.target.files?.[0] &&
                uploadSingle(e.target.files[0], (v) => set("deposit_slip_file", v))
              }
            />
          </div>
        )}

        <div>
          <div className="text-xs font-medium mb-1">Viambatanisho Vingine</div>
          {f.attachment_files.map((a) => (
            <FilePreview
              key={a.id}
              data={a.data}
              name={a.name}
              onPreview={() => setPreview(a.data)}
              onRemove={() =>
                set(
                  "attachment_files",
                  f.attachment_files.filter((x) => x.id !== a.id)
                )
              }
            />
          ))}
          <UploadBox
            label="Pakia viambatanisho"
            onClick={() => attachmentRef.current?.click()}
          />
          <input
            ref={attachmentRef}
            type="file"
            accept="image/*,application/pdf"
            multiple
            className="hidden"
            onChange={(e) => e.target.files && uploadAttachments(e.target.files)}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button className="btn" onClick={() => nav("/church/expenses")}>
          Ghairi
        </button>
        <button
          className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
          onClick={save}
          disabled={saving}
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
      </div>

      {preview && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4"
          onClick={() => setPreview(null)}
        >
          <div
            className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between px-4 py-3 border-b">
              <h3 className="font-semibold">Hakiki</h3>
              <button onClick={() => setPreview(null)}>
                <FiX size={18} />
              </button>
            </div>
            <div className="p-4 bg-slate-50 overflow-auto flex-1">
              {preview.startsWith("data:image/") ? (
                <img src={preview} alt="Preview" className="max-w-full mx-auto rounded" />
              ) : (
                <iframe src={preview} title="PDF" className="w-full h-[70vh] rounded" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function UploadBox({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full border-2 border-dashed border-slate-300 rounded-lg p-4 text-center hover:border-brand-400 hover:bg-brand-50 transition"
    >
      <FiUpload className="mx-auto text-slate-400 mb-1" size={20} />
      <div className="text-xs text-slate-600">{label}</div>
      <div className="text-[10px] text-slate-400 mt-0.5">
        JPG, PNG, WEBP, PDF · Max 2MB
      </div>
    </button>
  );
}

function FilePreview({
  data, name, onPreview, onRemove,
}: {
  data: string;
  name: string;
  onPreview: () => void;
  onRemove: () => void;
}) {
  const isImage = data.startsWith("data:image/");
  return (
    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2 mb-1">
      {isImage ? (
        <img src={data} alt={name} className="w-12 h-12 object-cover rounded" />
      ) : (
        <div className="w-12 h-12 rounded bg-red-100 text-red-700 flex items-center justify-center">
          <FiFileText size={20} />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium text-slate-800 truncate">{name}</div>
        <div className="text-[10px] text-slate-500">
          {isImage ? "Picha" : "PDF"}
        </div>
      </div>
      <button
        onClick={onPreview}
        className="p-1.5 rounded hover:bg-brand-50 text-brand-600"
      >
        <FiEye size={14} />
      </button>
      <button
        onClick={onRemove}
        className="p-1.5 rounded hover:bg-red-50 text-red-600"
      >
        <FiX size={14} />
      </button>
    </div>
  );
}