import { useState } from "react";
import {
  FiHome,
  FiPlus,
  FiEdit,
  FiTrash2,
  FiMapPin,
  FiMail,
  FiPhone,
  FiUser,
  FiX,
  FiSave,
  FiLock,
  FiEye,
} from "react-icons/fi";
import { useStore } from "../../lib/useStore";
import { listChurches, saveChurch, deleteChurch } from "../../lib/churches";
import { currentUser } from "../../lib/auth";
import { log } from "../../lib/audit";
import { getMtaa } from "../../lib/mtaa";
import type { Church, User } from "../../types";

export default function Churches() {
  const me = currentUser();
  const isAdmin = me?.role === "MTAa_PASTOR";

  const [churches, setChurches] = useStore<Church[]>(
    "churches",
    listChurches()
  );
  const [users] = useStore<User[]>("users", []);

  const [editing, setEditing] = useState<Church | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Church | null>(null);
  const [viewing, setViewing] = useState<Church | null>(null);

  const visible = isAdmin
    ? churches
    : churches.filter((c) => c.id === me?.churchId);

  const mtaa = getMtaa();

  const save = (c: Church) => {
    saveChurch(c);
    setChurches(listChurches());
    log(creating ? "CREATE" : "UPDATE", "church", c.id);
    setCreating(false);
    setEditing(null);
  };

  const confirmDelete = () => {
    if (!deleting) return;

    deleteChurch(deleting.id);
    setChurches(listChurches());
    log("DELETE", "church", deleting.id);
    setDeleting(null);

    if (viewing?.id === deleting.id) {
      setViewing(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiHome size={22} />
          </div>

          <div>
            <h1 className="page-title mb-0">Makanisa ya {mtaa.name}</h1>
            <p className="text-xs text-slate-500">
              {isAdmin
                ? `${visible.length} makanisa · Wewe ni Mchungaji Mkuu`
                : "Kanisa lako"}
            </p>
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="btn-primary inline-flex items-center gap-1.5 w-fit"
            onClick={() => setCreating(true)}
          >
            <FiPlus size={16} /> Ongeza Kanisa
          </button>
        )}
      </div>

      {/* CHURCHES TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {visible.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <FiHome size={28} className="mx-auto mb-2 text-slate-300" />
            Hakuna kanisa lililosajiliwa bado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-brand-50 text-left">
                <tr>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                    Na.
                  </th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                    Kanisa
                  </th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                    Anwani
                  </th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                    Mawasiliano
                  </th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">
                    Watumiaji
                  </th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">
                    Hali
                  </th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">
                    Vitendo
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {visible.map((c, index) => {
                  const staffCount = users.filter(
                    (u) => u.churchId === c.id
                  ).length;

                  return (
                    <tr key={c.id} className="hover:bg-brand-50/50">
                      <td className="p-3 text-slate-500">{index + 1}</td>

                      <td className="p-3">
                        <div className="font-semibold text-slate-800">
                          {c.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          Code: {c.code}
                        </div>
                      </td>

                      <td className="p-3 text-slate-600 min-w-[150px]">
                        <div className="flex items-center gap-1.5">
                          <FiMapPin
                            size={12}
                            className="shrink-0 text-slate-400"
                          />
                          <span>{c.address || "—"}</span>
                        </div>
                      </td>

                      <td className="p-3 text-slate-600 min-w-[170px]">
                        <div className="flex items-center gap-1.5">
                          <FiPhone
                            size={12}
                            className="shrink-0 text-slate-400"
                          />
                          <span>{c.phone || "—"}</span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <FiMail
                            size={12}
                            className="shrink-0 text-slate-400"
                          />
                          <span>{c.email || "—"}</span>
                        </div>
                      </td>

                      <td className="p-3 text-center">
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <FiUser size={13} />
                          {staffCount}
                        </span>
                      </td>

                      <td className="p-3 text-center">
                        <span
                          className={`inline-flex text-[10px] font-semibold px-2 py-1 rounded-md border ${
                            c.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-red-50 text-red-700 border-red-200"
                          }`}
                        >
                          {c.status === "ACTIVE" ? "Hai" : "Isiyo hai"}
                        </span>
                      </td>

                      <td className="p-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            className="btn inline-flex items-center gap-1 text-xs"
                            title="Angalia taarifa zote"
                            onClick={() => setViewing(c)}
                          >
                            <FiEye size={13} />
                            <span className="hidden lg:inline">Angalia</span>
                          </button>

                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                className="btn inline-flex items-center gap-1 text-xs"
                                title="Hariri kanisa"
                                onClick={() => setEditing(c)}
                              >
                                <FiEdit size={13} />
                                <span className="hidden lg:inline">Hariri</span>
                              </button>

                              <button
                                type="button"
                                className="btn inline-flex items-center gap-1 text-xs text-red-600"
                                title="Futa kanisa"
                                onClick={() => setDeleting(c)}
                              >
                                <FiTrash2 size={13} />
                                <span className="hidden lg:inline">Futa</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!isAdmin && (
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <FiLock size={12} />
          Huwezi kubadilisha taarifa za kanisa lingine.
        </div>
      )}

      {/* VIEW ALL CHURCH DATA MODAL */}
      {viewing && (
        <ChurchDetailsModal
          church={viewing}
          userCount={users.filter((u) => u.churchId === viewing.id).length}
          onClose={() => setViewing(null)}
          onEdit={
            isAdmin
              ? () => {
                  setEditing(viewing);
                  setViewing(null);
                }
              : undefined
          }
        />
      )}

      {/* CREATE / EDIT MODAL */}
      {(creating || editing) && (
        <ChurchForm
          church={
            editing ?? {
              id: crypto.randomUUID(),
              name: "",
              code: "",
              address: "",
              mtaaId: mtaa.id,
              phone: "",
              email: "",
              secAccount: "",
              status: "ACTIVE",
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
          }
          isNew={creating}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSave={save}
        />
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleting && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <h3 className="font-semibold text-slate-800">
                Thibitisha kufuta kanisa
              </h3>
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="p-1 rounded hover:bg-slate-100 text-slate-500"
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="p-4">
              <p className="text-sm text-slate-600">
                Kanisa <strong>{deleting.name}</strong> litafutwa. Watumiaji
                wake hawataweza kuingia. Una uhakika unataka kuendelea?
              </p>
            </div>

            <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-100">
              <button
                type="button"
                className="btn"
                onClick={() => setDeleting(null)}
              >
                Ghairi
              </button>
              <button
                type="button"
                className="btn-danger inline-flex items-center gap-1"
                onClick={confirmDelete}
              >
                <FiTrash2 size={14} /> Futa Kanisa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================= CHURCH DETAILS MODAL ================= */

function ChurchDetailsModal({
  church,
  userCount,
  onClose,
  onEdit,
}: {
  church: Church;
  userCount: number;
  onClose: () => void;
  onEdit?: () => void;
}) {
  const details: Array<[string, string]> = [
    ["Jina la Kanisa", church.name || "—"],
    ["Code ya Kanisa", church.code || "—"],
    ["Anwani", church.address || "—"],
    ["Namba ya Simu", church.phone || "—"],
    ["Barua Pepe", church.email || "—"],
    ["Akaunti ya SEC", church.secAccount || "—"],
    ["ID ya Mtaa", church.mtaaId || "—"],
    ["Hali ya Kanisa", church.status === "ACTIVE" ? "Hai" : "Isiyo hai"],
    ["Idadi ya Watumiaji", String(userCount)],
    ["Church ID", church.id],
    ["Tarehe ya Usajili", formatDateTime(church.createdAt)],
    ["Mara ya Mwisho Kusasishwa", formatDateTime(church.updatedAt)],
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
              <FiHome size={18} />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">
                Taarifa za Kanisa
              </h3>
              <p className="text-xs text-slate-500">{church.name}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-100 text-slate-500"
            aria-label="Funga"
          >
            <FiX size={19} />
          </button>
        </div>

        <div className="p-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {details.map(([label, value]) => (
              <div
                key={label}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3"
              >
                <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  {label}
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-800 break-words">
                  {value}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-100">
          <button type="button" className="btn" onClick={onClose}>
            Funga
          </button>
          {onEdit && (
            <button
              type="button"
              className="btn-primary inline-flex items-center gap-1"
              onClick={onEdit}
            >
              <FiEdit size={14} /> Hariri Taarifa
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function formatDateTime(value?: string) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString();
}

/* ================= CREATE / EDIT CHURCH MODAL ================= */

function ChurchForm({
  church,
  isNew,
  onClose,
  onSave,
}: {
  church: Church;
  isNew: boolean;
  onClose: () => void;
  onSave: (c: Church) => void;
}) {
  const [f, setF] = useState(church);

  const set = <K extends keyof Church>(k: K, v: Church[K]) =>
    setF((x) => ({ ...x, [k]: v }));

  const canSave = f.name.trim() && f.code.trim();

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 sticky top-0 bg-white z-10">
          <h3 className="font-semibold text-slate-800">
            {isNew ? "Ongeza Kanisa" : "Hariri Kanisa"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-100 text-slate-500"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-600">
              Jina la Kanisa *
            </span>
            <input
              className="input mt-1"
              value={f.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">
              Code *
            </span>
            <input
              className="input mt-1"
              value={f.code}
              onChange={(e) => set("code", e.target.value)}
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">
              Anwani
            </span>
            <input
              className="input mt-1"
              value={f.address}
              onChange={(e) => set("address", e.target.value)}
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">
              Simu
            </span>
            <input
              className="input mt-1"
              value={f.phone ?? ""}
              onChange={(e) => set("phone", e.target.value)}
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">
              Email
            </span>
            <input
              type="email"
              className="input mt-1"
              value={f.email ?? ""}
              onChange={(e) => set("email", e.target.value)}
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">
              Akaunti ya SEC
            </span>
            <input
              className="input mt-1"
              value={f.secAccount}
              onChange={(e) => set("secAccount", e.target.value)}
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">
              Hali
            </span>
            <select
              className="input mt-1"
              value={f.status}
              onChange={(e) =>
                set("status", e.target.value as "ACTIVE" | "INACTIVE")
              }
            >
              <option value="ACTIVE">Hai</option>
              <option value="INACTIVE">Isiyo hai</option>
            </select>
          </label>
        </div>

        <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-100">
          <button
            type="button"
            className="btn inline-flex items-center gap-1"
            onClick={onClose}
          >
            <FiX size={14} /> Ghairi
          </button>

          <button
            type="button"
            className="btn-primary inline-flex items-center gap-1 disabled:opacity-50"
            disabled={!canSave}
            onClick={() =>
              onSave({
                ...f,
                name: f.name.trim(),
                code: f.code.trim(),
                updatedAt: new Date().toISOString(),
              })
            }
          >
            <FiSave size={14} /> {isNew ? "Ongeza" : "Hifadhi"}
          </button>
        </div>
      </div>
    </div>
  );
}
