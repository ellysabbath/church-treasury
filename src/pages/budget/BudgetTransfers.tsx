
import { useMemo, useState } from "react";
import html2pdf from "html2pdf.js";
import Field from "../../components/Field";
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
  FiPlus,
  FiTrash2,
 
} from "react-icons/fi";

import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { ACCOUNTS } from "../../lib/accounts";
import { money, todayISO, currentMonth } from "../../lib/format";
import type { BudgetTransfer } from "../../types";
import { BsArrowRightCircle } from "react-icons/bs";

type ActionType = "preview" | "download" | "print" | "share";

export default function BudgetTransfers() {
  const [church] = useActiveChurch();

  const [all, setAll] = useStore<BudgetTransfer[]>("transfers", []);

  const transfers = all.filter(
    (t) => t.churchId === church.id
  );

  const [f, setF] = useState<BudgetTransfer>({
    id: "",
    churchId: church.id,
    fromId: ACCOUNTS[1]?.id ?? ACCOUNTS[0]?.id ?? "",
    toId: ACCOUNTS[2]?.id ?? ACCOUNTS[0]?.id ?? "",
    amount: 0,
    reason: "",
    approvedBy: "",
    date: todayISO(),
  });

  // Filters
  const [month, setMonth] = useState(currentMonth());
  const [deptId, setDeptId] = useState("");

  // Modal states
  const [showTransferModal, setShowTransferModal] = useState(false);

  const [modal, setModal] = useState<{
    type: ActionType;
    transfer: BudgetTransfer;
  } | null>(null);

  const [previewTransfer, setPreviewTransfer] =
    useState<BudgetTransfer | null>(null);

  const months = useMemo(
    () =>
      Array.from(
        new Set(transfers.map((t) => t.date.slice(0, 7)))
      ).sort().reverse(),
    [transfers]
  );

  const filtered = useMemo(
    () =>
      transfers.filter((t) => {
        const matchesMonth =
          !month || t.date.startsWith(month);

        const matchesDept =
          !deptId ||
          t.fromId === deptId ||
          t.toId === deptId;

        return matchesMonth && matchesDept;
      }),
    [transfers, month, deptId]
  );

  const total = filtered.reduce(
    (sum, t) => sum + t.amount,
    0
  );

  // Open transfer modal
  const openTransferModal = () => {
    setF({
      id: "",
      churchId: church.id,
      fromId: ACCOUNTS[1]?.id ?? ACCOUNTS[0]?.id ?? "",
      toId: ACCOUNTS[2]?.id ?? ACCOUNTS[0]?.id ?? "",
      amount: 0,
      reason: "",
      approvedBy: "",
      date: todayISO(),
    });

    setShowTransferModal(true);
  };

  // Save transfer
  const save = () => {
    if (!f.fromId || !f.toId) {
      return alert("Chagua akaunti zote mbili.");
    }

    if (!f.amount || f.amount <= 0) {
      return alert("Kiasi lazima kiwe zaidi ya 0.");
    }

    if (f.fromId === f.toId) {
      return alert(
        "Huwezi kuhamisha kwenda akaunti ileile."
      );
    }

    if (!f.date) {
      return alert("Weka tarehe ya uhamishaji.");
    }

    const newTransfer: BudgetTransfer = {
      ...f,
      id: crypto.randomUUID(),
      churchId: church.id,
    };

    setAll((previous) => [...previous, newTransfer]);

    setShowTransferModal(false);

    alert("Uhamishaji wa bajeti umehifadhiwa.");
  };

  // Delete transfer
  const remove = (id: string) => {
    if (!confirm("Una uhakika unataka kufuta uhamishaji huu?")) {
      return;
    }

    setAll((previous) =>
      previous.filter((t) => t.id !== id)
    );
  };

  // Generate transfer text
  const generateText = (t: BudgetTransfer) => {
    const from =
      ACCOUNTS.find((a) => a.id === t.fromId)?.name ??
      t.fromId;

    const to =
      ACCOUNTS.find((a) => a.id === t.toId)?.name ??
      t.toId;

    return [
      "Uhamishaji wa Bajeti",
      `Kanisa: ${church.name} (${church.code})`,
      `Tarehe: ${t.date}`,
      `Kutoka: ${from}`,
      `Kwenda: ${to}`,
      `Kiasi: ${money(t.amount)}`,
      `Sababu: ${t.reason || "—"}`,
      `Aliyeidhinisha: ${t.approvedBy || "—"}`,
    ].join("\n");
  };

  // Preview
  const handlePreview = () => {
    if (!modal) return;

    setPreviewTransfer(modal.transfer);
    setModal(null);
  };

  // Download PDF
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
        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "portrait",
        },
      })
      .from(element)
      .save();

    setModal(null);
  };

  // Print
  const handlePrint = () => {
    if (!modal) return;

    setPreviewTransfer(modal.transfer);
    setModal(null);

    setTimeout(() => {
      window.print();
    }, 300);
  };

  // Share
  const handleShare = async () => {
    if (!modal) return;

    const text = generateText(modal.transfer);

    if (navigator.share) {
      try {
        await navigator.share({
          title: "Uhamishaji wa Bajeti",
          text,
        });
      } catch {
        // User cancelled sharing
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

  return (
    <div className="space-y-5">

      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="page-title">
            Uhamishaji wa Bajeti
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            {church.name} — Hamisha fedha kati ya akaunti za bajeti.
          </p>
        </div>

        <button
          onClick={openTransferModal}
          className="btn-primary inline-flex items-center justify-center gap-2"
        >
          <BsArrowRightCircle size={16} />
          Hamisha Bajeti
        </button>
      </div>

      {/* FILTERS AND TOTAL */}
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

            {ACCOUNTS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:ml-auto flex items-center gap-2 text-sm">
          <FiFilter className="text-slate-400" size={14} />

          <span className="text-slate-500">
            {filtered.length} rekodi ·
          </span>

          <span className="font-semibold text-slate-800">
            {money(total)}
          </span>
        </div>
      </div>

      {/* TRANSFERS TABLE */}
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
              <tr
                key={t.id}
                className="hover:bg-brand-50/50"
              >
                <td className="p-3">{t.date}</td>

                <td className="p-3">
                  {ACCOUNTS.find((a) => a.id === t.fromId)?.name ?? t.fromId}
                </td>

                <td className="p-3">
                  {ACCOUNTS.find((a) => a.id === t.toId)?.name ?? t.toId}
                </td>

                <td className="p-3 text-right font-medium">
                  {money(t.amount)}
                </td>

                <td className="p-3 text-slate-600">
                  {t.reason || "—"}
                </td>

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
                      onClick={() =>
                        setModal({ type: "print", transfer: t })
                      }
                    >
                      <FiPrinter size={14} />
                    </IconBtn>

                    <IconBtn
                      title="Share"
                      onClick={() =>
                        setModal({ type: "share", transfer: t })
                      }
                    >
                      <FiShare2 size={14} />
                    </IconBtn>

                    <IconBtn
                      title="Futa"
                      onClick={() => remove(t.id)}
                      danger
                    >
                      <FiTrash2 size={14} />
                    </IconBtn>

                  </div>
                </td>
              </tr>
            ))}

            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="p-8 text-center text-slate-400"
                >
                  Hakuna uhamishaji kwa vichujio hivi.
                </td>
              </tr>
            )}

          </tbody>

          {filtered.length > 0 && (
            <tfoot className="bg-brand-50">
              <tr>
                <td
                  colSpan={3}
                  className="p-3 font-bold text-brand-900"
                >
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
                  {church.name}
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
                    onChange={(e) =>
                      setF({ ...f, date: e.target.value })
                    }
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
                      setF({
                        ...f,
                        amount: Number(e.target.value),
                      })
                    }
                  />
                </Field>

                <Field label="Kutoka Akaunti / Idara">
                  <select
                    className="input"
                    value={f.fromId}
                    onChange={(e) =>
                      setF({ ...f, fromId: e.target.value })
                    }
                  >
                    {ACCOUNTS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Kwenda Akaunti / Idara">
                  <select
                    className="input"
                    value={f.toId}
                    onChange={(e) =>
                      setF({ ...f, toId: e.target.value })
                    }
                  >
                    {ACCOUNTS.map((a) => (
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
                    value={f.approvedBy}
                    onChange={(e) =>
                      setF({ ...f, approvedBy: e.target.value })
                    }
                  />
                </Field>

                <Field label="Sababu ya Uhamishaji">
                  <input
                    className="input"
                    placeholder="Eleza sababu ya uhamishaji"
                    value={f.reason}
                    onChange={(e) =>
                      setF({ ...f, reason: e.target.value })
                    }
                  />
                </Field>

              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-sm text-blue-800">
                <p className="font-semibold">
                  <FiCheckCircle className="inline mr-1" />
                  Kumbuka
                </p>

                <p className="mt-1 text-xs leading-relaxed">
                  Hakikisha umechagua akaunti sahihi ya kutoa
                  na akaunti ya kupokea kabla ya kuhifadhi.
                </p>
              </div>

            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 p-5 border-t border-slate-100">

              <button
                className="btn"
                onClick={() => setShowTransferModal(false)}
              >
                Ghairi
              </button>

              <button
                className="btn-primary inline-flex items-center justify-center gap-2"
                onClick={save}
              >
                <FiCheckCircle size={16} />
                Hifadhi Uhamishaji
              </button>

            </div>

          </div>
        </div>
      )}

      {/* CONFIRM MODAL */}
      {modal && (
        <ConfirmModal
          type={modal.type}
          transfer={modal.transfer}
          onCancel={() => setModal(null)}
          onConfirm={confirmAction}
        />
      )}

      {/* PREVIEW MODAL */}
      {previewTransfer && (
        <PreviewModal
          transfer={previewTransfer}
          churchName={church.name}
          churchCode={church.code}
          onClose={() => setPreviewTransfer(null)}
        />
      )}

      {/* Hidden PDF content */}
      {previewTransfer && (
        <div
          id={`print-${previewTransfer.id}`}
          className="fixed -left-[9999px] top-0 w-[750px] bg-white"
        >
          <PrintView
            transfer={previewTransfer}
            churchName={church.name}
            churchCode={church.code}
          />
        </div>
      )}

    </div>
  );
}

/* ================= SMALL COMPONENTS ================= */

function IconBtn({
  children,
  title,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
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

function ConfirmModal({
  type,
  transfer,
  onCancel,
  onConfirm,
}: {
  type: ActionType;
  transfer: BudgetTransfer;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const labels: Record<ActionType, string> = {
    preview: "Kuonyesha hakiki ya uhamishaji?",
    download: "Kupakua uhamishaji huu?",
    print: "Kuchapisha uhamishaji huu?",
    share: "Kushiriki uhamishaji huu?",
  };

  const icons: Record<ActionType, React.ReactNode> = {
    preview: <FiEye size={20} />,
    download: <FiDownload size={20} />,
    print: <FiPrinter size={20} />,
    share: <FiShare2 size={20} />,
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md">

        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
              {icons[type]}
            </div>

            <h3 className="font-semibold text-slate-800">
              Thibitisha
            </h3>
          </div>

          <button
            onClick={onCancel}
            className="p-1 rounded hover:bg-slate-100 text-slate-500"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-sm text-slate-600">
            {labels[type]}
          </p>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-600 space-y-1">

            <div className="flex justify-between">
              <span className="text-slate-500">Tarehe</span>
              <span className="font-medium">{transfer.date}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Kutoka</span>
              <span className="font-medium">
                {ACCOUNTS.find((a) => a.id === transfer.fromId)?.name ?? transfer.fromId}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Kwenda</span>
              <span className="font-medium">
                {ACCOUNTS.find((a) => a.id === transfer.toId)?.name ?? transfer.toId}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Kiasi</span>
              <span className="font-semibold text-brand-700">
                {money(transfer.amount)}
              </span>
            </div>

          </div>
        </div>

        <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-100">
          <button className="btn" onClick={onCancel}>
            Ghairi
          </button>

          <button
            className="btn-primary inline-flex items-center gap-1"
            onClick={onConfirm}
          >
            <FiCheckCircle size={14} />
            Endelea
          </button>
        </div>

      </div>
    </div>
  );
}

function PreviewModal({
  transfer,
  churchName,
  churchCode,
  onClose,
}: {
  transfer: BudgetTransfer;
  churchName: string;
  churchCode: string;
  onClose: () => void;
}) {
  const from =
    ACCOUNTS.find((a) => a.id === transfer.fromId)?.name ??
    transfer.fromId;

  const to =
    ACCOUNTS.find((a) => a.id === transfer.toId)?.name ??
    transfer.toId;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col">

        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2">
            <FiFileText className="text-brand-600" size={18} />
            <h3 className="font-semibold text-slate-800">
              Hakiki ya Uhamishaji
            </h3>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-100 text-slate-500"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
          <div className="bg-white border border-slate-200 rounded-lg p-8 shadow-sm">

            <div className="text-center mb-6">
              <div className="font-bold text-lg text-slate-800">
                {churchName}
              </div>

              <div className="text-xs text-slate-500">
                {churchCode}
              </div>

              <div className="text-xs text-slate-500 mt-1">
                Uhamishaji wa Bajeti
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-3 text-sm">
              <Row label="Tarehe" value={transfer.date} />
              <Row label="Kutoka" value={from} />
              <Row label="Kwenda" value={to} />
              <Row label="Kiasi" value={money(transfer.amount)} bold />
              <Row label="Sababu" value={transfer.reason || "—"} />
              <Row label="Aliyeidhinisha" value={transfer.approvedBy || "—"} />
            </div>

            <div className="mt-10 grid grid-cols-2 gap-6 text-xs text-center">
              <div className="border-t border-slate-300 pt-1">
                Mweka Hazina
              </div>

              <div className="border-t border-slate-300 pt-1">
                Mchungaji / Mzee
              </div>
            </div>

          </div>
        </div>

        <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-100 shrink-0">
          <button className="btn" onClick={onClose}>
            Funga
          </button>

          <button
            className="btn-primary inline-flex items-center gap-1"
            onClick={() => window.print()}
          >
            <FiPrinter size={14} />
            Chapisha
          </button>
        </div>

      </div>
    </div>
  );
}

function Row({
  label,
  value,
  bold,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-slate-500">{label}</span>

      <span
        className={
          bold
            ? "font-bold text-brand-700"
            : "font-medium text-slate-800"
        }
      >
        {value}
      </span>
    </div>
  );
}

function PrintView({
  transfer,
  churchName,
  churchCode,
}: {
  transfer: BudgetTransfer;
  churchName: string;
  churchCode: string;
}) {
  const from =
    ACCOUNTS.find((a) => a.id === transfer.fromId)?.name ??
    transfer.fromId;

  const to =
    ACCOUNTS.find((a) => a.id === transfer.toId)?.name ??
    transfer.toId;

  return (
    <div className="p-10 text-slate-800">
      <div className="text-center mb-6">
        <div className="font-bold text-lg">{churchName}</div>
        <div className="text-xs">{churchCode}</div>
        <div className="text-xs mt-1">Uhamishaji wa Bajeti</div>
      </div>

      <div className="space-y-2 text-sm">
        <Row label="Tarehe" value={transfer.date} />
        <Row label="Kutoka" value={from} />
        <Row label="Kwenda" value={to} />
        <Row label="Kiasi" value={money(transfer.amount)} bold />
        <Row label="Sababu" value={transfer.reason || "—"} />
        <Row label="Aliyeidhinisha" value={transfer.approvedBy || "—"} />
      </div>

      <div className="mt-16 grid grid-cols-2 gap-6 text-xs text-center">
        <div className="border-t pt-1">Mweka Hazina</div>
        <div className="border-t pt-1">Mchungaji / Mzee</div>
      </div>
    </div>
  );
}
