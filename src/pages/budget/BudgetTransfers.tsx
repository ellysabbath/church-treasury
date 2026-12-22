// ============================================================
// src/pages/budget/BudgetTransfers.tsx — Uhamishaji wa Bajeti
// ============================================================
import { useEffect, useMemo, useState } from "react";
import html2pdf from "html2pdf.js";
import {
  FiEye,
  FiDownload,
  FiPrinter,
  FiShare2,
  FiX,
  FiCheckCircle,
  FiFileText,
  FiFilter,
  FiCalendar,
  FiBriefcase,
  FiTrash2,
  FiLoader,
  FiAlertCircle,
  FiRefreshCw,
  
} from "react-icons/fi";
import { BsArrowRightCircle } from "react-icons/bs";

import { money } from "../../lib/format";
import Field from "../../components/Field";
import { useAuth } from "../../lib/AuthContext";
import { isMchungaji, getChurchFilterParams } from "../../lib/aut";
import { api } from "../../lib/api";
import {
  fetchTransfers,
  fetchDepartments,
  
  createTransfer,
  deleteTransfer,
  type BudgetTransfer,
  type Department,
} from "../../lib/budgetsApi";

// ---------- local types ----------
type ActionType = "preview" | "download" | "print" | "share";

type TransferForm = {
  from_dept: string;
  to_dept: string;
  amount: number;
  reason: string;
  approved_by: string;
  date: string;
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

// ============================================================
// MAIN
// ============================================================
export default function BudgetTransfers() {
  const { user, loading: authLoading } = useAuth();
  const mchungaji = isMchungaji(user);

  const [churches, setChurches] = useState<
    { id: string; name: string; code: string }[]
  >([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [transfers, setTransfers] = useState<BudgetTransfer[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");

  const [f, setF] = useState<TransferForm>({
    from_dept: "",
    to_dept: "",
    amount: 0,
    reason: "",
    approved_by: "",
    date: todayISO(),
  });

  // filters
  const [month, setMonth] = useState(currentMonth());
  const [deptId, setDeptId] = useState("");

  // modals
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [modal, setModal] = useState<{
    type: ActionType;
    transfer: BudgetTransfer;
  } | null>(null);
  const [previewTransfer, setPreviewTransfer] = useState<BudgetTransfer | null>(
    null
  );

  // AUTO church ID
  const [churchId, setChurchId] = useState<string>("");

  // ---------- load ----------
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");

    try {
      // 1. Churches filtered kwa role
      const churchParams = getChurchFilterParams(user);
      const cRes = await api.get("/churches/", { params: churchParams });
      const cs: { id: string; name: string; code: string }[] = Array.isArray(
        cRes.data
      )
        ? cRes.data
        : cRes.data?.results ?? [];
      setChurches(cs);

      // 2. AUTO church ID
      let cid = churchId;
      if (cs.length > 0) {
        if (mchungaji) {
          const exists = cs.find((c) => c.id === churchId);
          if (!exists) {
            cid = cs[0].id;
            setChurchId(cid);
          }
        } else {
          const own = cs.find((c) => c.id === user?.church);
          cid = own?.id ?? cs[0].id;
          setChurchId(cid);
        }
      }

      // 3. Departments
      const ds = await fetchDepartments();
      setDepartments(ds);

      // 4. Transfers
      if (cid) {
        const ts = await fetchTransfers(cid);
        setTransfers(ts);
      } else {
        setTransfers([]);
      }
    } catch (e: any) {
      setErr(e?.response?.data?.detail || "Imeshindwa kupakia data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (authLoading || !user) return;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id]);

  const church = useMemo(
    () => churches.find((c) => c.id === churchId) || churches[0],
    [churches, churchId]
  );

  const activeDepartments = useMemo(
    () =>
      departments
        .filter((d) => !d.is_auto_sadaka)
        .sort((a, b) => a.sort_order - b.sort_order),
    [departments]
  );

  const deptName = (id: string) => {
    const d = departments.find((x) => x.id === id);
    return d?.name ?? id;
  };

  // ---------- months list ----------
  const months = useMemo(
    () =>
      Array.from(new Set(transfers.map((t) => String(t.date).slice(0, 7))))
        .sort()
        .reverse(),
    [transfers]
  );

  // ---------- filtered ----------
  const filtered = useMemo(
    () =>
      transfers.filter((t) => {
        const matchesMonth = !month || String(t.date).startsWith(month);
        const matchesDept =
          !deptId || t.from_dept === deptId || t.to_dept === deptId;
        return matchesMonth && matchesDept;
      }),
    [transfers, month, deptId]
  );

  const total = filtered.reduce((s, t) => s + Number(t.amount), 0);

  // ---------- open modal ----------
  const openTransferModal = () => {
    setF({
      from_dept: activeDepartments[0]?.id ?? "",
      to_dept: activeDepartments[1]?.id ?? activeDepartments[0]?.id ?? "",
      amount: 0,
      reason: "",
      approved_by: "",
      date: todayISO(),
    });
    setShowTransferModal(true);
  };

  // ---------- save ----------
  const save = async () => {
    if (!f.from_dept || !f.to_dept) return alert("Chagua akaunti zote mbili.");
    if (!f.amount || f.amount <= 0) return alert("Kiasi lazima kiwe zaidi ya 0.");
    if (f.from_dept === f.to_dept)
      return alert("Huwezi kuhamisha kwenda akaunti ileile.");
    if (!f.date) return alert("Weka tarehe ya uhamishaji.");
    if (!churchId) return alert("Chagua kanisa kwanza.");

    try {
      const created = await createTransfer({
        church: churchId,
        from_dept: f.from_dept,
        to_dept: f.to_dept,
        amount: Number(f.amount),
        reason: f.reason,
        approved_by: f.approved_by || null,
        date: f.date,
      });
      setTransfers((prev) => [created, ...prev]);
      setShowTransferModal(false);
      alert("Uhamishaji wa bajeti umehifadhiwa.");
    } catch (e: any) {
      alert(e?.response?.data?.detail || "Imeshindwa kuhifadhi uhamishaji.");
    }
  };

  // ---------- delete ----------
  const remove = async (id: string) => {
    if (!confirm("Una uhakika unataka kufuta uhamishaji huu?")) return;
    try {
      await deleteTransfer(id);
      setTransfers((prev) => prev.filter((t) => t.id !== id));
    } catch (e: any) {
      alert(e?.response?.data?.detail || "Imeshindwa kufuta uhamishaji.");
    }
  };

  // ---------- text ----------
  const generateText = (t: BudgetTransfer) =>
    [
      "Uhamishaji wa Bajeti",
      `Kanisa: ${church?.name ?? ""} (${church?.code ?? ""})`,
      `Tarehe: ${t.date}`,
      `Kutoka: ${deptName(t.from_dept)}`,
      `Kwenda: ${deptName(t.to_dept)}`,
      `Kiasi: ${money(Number(t.amount))}`,
      `Sababu: ${t.reason || "Hakuna"}`,
      `Aliyeidhinisha: ${t.approved_by || "Hakuna"}`,
    ].join("\n");

  // ---------- actions ----------
  const handlePreview = () => {
    if (!modal) return;
    setPreviewTransfer(modal.transfer);
    setModal(null);
  };

  const handleDownload = async () => {
    if (!modal) return;
    const t = modal.transfer;
    const element = document.getElementById(`print-${t.id}`);
    if (!element) {
      alert("Imeshindikana kupata taarifa za PDF.");
      return;
    }
    await html2pdf()
      .set({
        margin: 10,
        filename: `uhamishaji-${t.date}.pdf`,
        html2canvas: { scale: 2 },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      })
      .from(element)
      .save();
    setModal(null);
  };

  const handlePrint = () => {
    if (!modal) return;
    setPreviewTransfer(modal.transfer);
    setModal(null);
    setTimeout(() => window.print(), 300);
  };

  const handleShare = async () => {
    if (!modal) return;
    const text = generateText(modal.transfer);
    if (navigator.share) {
      try {
        await navigator.share({ title: "Uhamishaji wa Bajeti", text });
      } catch {
        /* user cancelled */
      }
    } else {
      await navigator.clipboard.writeText(text);
      alert("Maandishi yamenakiliwa.");
    }
    setModal(null);
  };

  const confirmAction = () => {
    if (!modal) return;
    if (modal.type === "preview") handlePreview();
    else if (modal.type === "download") handleDownload();
    else if (modal.type === "print") handlePrint();
    else if (modal.type === "share") handleShare();
  };

  // ---------- render ----------
  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia uhamishaji...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="page-title">Uhamishaji wa Bajeti</h1>
          <p className="text-sm text-slate-500 mt-1">
            {church?.name || "Kanisa"} - Hamisha fedha kati ya akaunti za
            bajeti.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs"
          >
            <FiRefreshCw
              size={14}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={openTransferModal}
            className="btn-primary inline-flex items-center justify-center gap-2"
          >
            <BsArrowRightCircle size={16} />
            Hamisha Bajeti
          </button>
        </div>
      </div>

      {/* ERROR */}
      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* FILTERS */}
      <div className="card flex flex-col md:flex-row gap-3 md:items-center">
        <div className="flex items-center gap-2">
          <FiCalendar className="text-slate-400" size={16} />
          <select
            className="input md:max-w-[160px]"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            <option value="">Miezi yote</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <FiBriefcase className="text-slate-400" size={16} />
          <select
            className="input md:max-w-[220px]"
            value={deptId}
            onChange={(e) => setDeptId(e.target.value)}
          >
            <option value="">Akaunti zote</option>
            {activeDepartments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:ml-auto flex items-center gap-2 text-sm">
          <FiFilter className="text-slate-400" size={14} />
          <span className="text-slate-500">{filtered.length} rekodi</span>
          <span className="text-slate-400">/</span>
          <span className="font-semibold text-slate-800">{money(total)}</span>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                Tarehe
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                Kutoka
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                Kwenda
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                Kiasi
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                Sababu
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">
                Vitendo
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {filtered.map((t) => (
              <tr key={t.id} className="hover:bg-brand-50/50">
                <td className="p-3">{t.date}</td>
                <td className="p-3">
                  {t.from_dept_name || deptName(t.from_dept)}
                </td>
                <td className="p-3">
                  {t.to_dept_name || deptName(t.to_dept)}
                </td>
                <td className="p-3 text-right font-medium">
                  {money(Number(t.amount))}
                </td>
                <td className="p-3 text-slate-600">{t.reason || "Hakuna"}</td>
                <td className="p-3">
                  <div className="flex items-center justify-center gap-1">
                    <IconBtn
                      title="Preview"
                      onClick={() =>
                        setModal({ type: "preview", transfer: t })
                      }
                    >
                      <FiEye size={14} />
                    </IconBtn>
                    <IconBtn
                      title="Download"
                      onClick={() =>
                        setModal({ type: "download", transfer: t })
                      }
                    >
                      <FiDownload size={14} />
                    </IconBtn>
                    <IconBtn
                      title="Print"
                      onClick={() => setModal({ type: "print", transfer: t })}
                    >
                      <FiPrinter size={14} />
                    </IconBtn>
                    <IconBtn
                      title="Share"
                      onClick={() => setModal({ type: "share", transfer: t })}
                    >
                      <FiShare2 size={14} />
                    </IconBtn>
                    <IconBtn title="Futa" onClick={() => remove(t.id)} danger>
                      <FiTrash2 size={14} />
                    </IconBtn>
                  </div>
                </td>
              </tr>
            ))}

            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  Hakuna uhamishaji kwa vichujio hivi.
                </td>
              </tr>
            )}
          </tbody>

          {filtered.length > 0 && (
            <tfoot className="bg-brand-50">
              <tr>
                <td colSpan={3} className="p-3 font-bold text-brand-900">
                  JUMLA
                </td>
                <td className="p-3 text-right font-bold text-brand-900">
                  {money(total)}
                </td>
                <td colSpan={2}></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* TRANSFER FORM MODAL */}
      {showTransferModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowTransferModal(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 text-brand-700">
                  <BsArrowRightCircle size={20} />
                  <h2 className="text-lg font-bold text-slate-800">
                    Hamisha Bajeti
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {church?.name || ""}
                </p>
              </div>

              <button
                onClick={() => setShowTransferModal(false)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <FiX size={20} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Tarehe ya Uhamishaji">
                  <input
                    type="date"
                    className="input"
                    value={f.date}
                    onChange={(e) => setF({ ...f, date: e.target.value })}
                  />
                </Field>

                <Field label="Kiasi cha Kuhamisha">
                  <input
                    type="number"
                    min="1"
                    className="input"
                    placeholder="Weka kiasi"
                    value={f.amount || ""}
                    onChange={(e) =>
                      setF({ ...f, amount: Number(e.target.value) })
                    }
                  />
                </Field>

                <Field label="Kutoka Akaunti / Idara">
                  <select
                    className="input"
                    value={f.from_dept}
                    onChange={(e) => setF({ ...f, from_dept: e.target.value })}
                  >
                    <option value="">Chagua akaunti</option>
                    {activeDepartments.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Kwenda Akaunti / Idara">
                  <select
                    className="input"
                    value={f.to_dept}
                    onChange={(e) => setF({ ...f, to_dept: e.target.value })}
                  >
                    <option value="">Chagua akaunti</option>
                    {activeDepartments.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Aliyeidhinisha">
                  <input
                    className="input"
                    placeholder="Jina la aliyeidhinisha"
                    value={f.approved_by}
                    onChange={(e) =>
                      setF({ ...f, approved_by: e.target.value })
                    }
                  />
                </Field>

                <Field label="Sababu">
                  <input
                    className="input"
                    placeholder="Sababu ya uhamishaji"
                    value={f.reason}
                    onChange={(e) => setF({ ...f, reason: e.target.value })}
                  />
                </Field>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  className="btn inline-flex items-center gap-1"
                  onClick={() => setShowTransferModal(false)}
                >
                  <FiX size={14} />
                  Ghairi
                </button>
                <button
                  className="btn-primary inline-flex items-center gap-1"
                  onClick={save}
                >
                  <FiCheckCircle size={14} />
                  Hifadhi Uhamishaji
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ACTION CONFIRM MODAL */}
      {modal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModal(null)}
        >
          <div
            className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
                  <FiFileText size={16} />
                </div>
                <h3 className="font-semibold text-slate-800">
                  {modal.type === "preview" && "Angalia Uhamishaji"}
                  {modal.type === "download" && "Pakua PDF"}
                  {modal.type === "print" && "Chapisha"}
                  {modal.type === "share" && "Shiriki"}
                </h3>
              </div>
              <button
                onClick={() => setModal(null)}
                className="p-1 rounded hover:bg-slate-100 text-slate-500"
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-sm text-slate-600">
                {modal.type === "preview" &&
                  "Una uhakika unataka kuangalia uhamishaji huu?"}
                {modal.type === "download" &&
                  "Una uhakika unataka kupakua uhamishaji huu kama PDF?"}
                {modal.type === "print" &&
                  "Una uhakika unataka kuchapisha uhamishaji huu?"}
                {modal.type === "share" &&
                  "Una uhakika unataka kushiriki uhamishaji huu?"}
              </p>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tarehe:</span>
                    <span className="font-medium">{modal.transfer.date}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Kutoka:</span>
                    <span className="font-medium">
                      {modal.transfer.from_dept_name ||
                        deptName(modal.transfer.from_dept)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Kwenda:</span>
                    <span className="font-medium">
                      {modal.transfer.to_dept_name ||
                        deptName(modal.transfer.to_dept)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Kiasi:</span>
                    <span className="font-bold text-brand-700">
                      {money(Number(modal.transfer.amount))}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-100">
              <button
                className="btn inline-flex items-center gap-1"
                onClick={() => setModal(null)}
              >
                <FiX size={14} />
                Ghairi
              </button>
              <button
                className="btn-primary inline-flex items-center gap-1"
                onClick={confirmAction}
              >
                <FiCheckCircle size={14} />
                Endelea
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW MODAL */}
      {previewTransfer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewTransfer(null)}
        >
          <div
            className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <h3 className="font-semibold text-slate-800">
                Uhamishaji wa Bajeti
              </h3>
              <button
                onClick={() => setPreviewTransfer(null)}
                className="p-1 rounded hover:bg-slate-100 text-slate-500"
              >
                <FiX size={18} />
              </button>
            </div>

            <div
              id={`print-${previewTransfer.id}`}
              className="p-6 space-y-4"
            >
              <div className="text-center border-b border-slate-200 pb-4">
                <h2 className="text-lg font-bold text-brand-700">
                  {church?.name || "Kanisa"}
                </h2>
                <p className="text-xs text-slate-500">
                  {church?.code || ""}
                </p>
                <h3 className="text-base font-semibold text-slate-800 mt-2">
                  Uhamishaji wa Bajeti
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs text-slate-500">Tarehe</div>
                  <div className="font-medium">{previewTransfer.date}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Kiasi</div>
                  <div className="font-bold text-brand-700">
                    {money(Number(previewTransfer.amount))}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Kutoka</div>
                  <div className="font-medium">
                    {previewTransfer.from_dept_name ||
                      deptName(previewTransfer.from_dept)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Kwenda</div>
                  <div className="font-medium">
                    {previewTransfer.to_dept_name ||
                      deptName(previewTransfer.to_dept)}
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-slate-500">Sababu</div>
                  <div className="font-medium">
                    {previewTransfer.reason || "Hakuna"}
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-slate-500">
                    Aliyeidhinisha
                  </div>
                  <div className="font-medium">
                    {previewTransfer.approved_by || "Hakuna"}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-100">
              <button
                className="btn inline-flex items-center gap-1"
                onClick={() => setPreviewTransfer(null)}
              >
                <FiX size={14} />
                Funga
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// ICON BUTTON
// ============================================================
function IconBtn({
  children,
  title,
  onClick,
  danger = false,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`p-1.5 rounded-md border transition-colors ${
        danger
          ? "border-red-200 text-red-600 hover:bg-red-50"
          : "border-slate-200 text-slate-600 hover:bg-brand-50 hover:text-brand-700"
      }`}
    >
      {children}
    </button>
  );
}