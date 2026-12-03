import { useState } from "react";
import {
  FiHome, FiPlus, FiEdit, FiTrash2, FiMapPin, FiMail, FiPhone,
  FiUser, FiX, FiSave, FiLock,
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
  const [churches, setChurches] = useStore<Church[]>("churches", listChurches());
  const [users] = useStore<User[]>("users", []);
  const [editing, setEditing] = useState<Church | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Church | null>(null);

  const visible = isAdmin ? churches : churches.filter((c) => c.id === me?.churchId);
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
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiHome className="text-brand-600" size={22} />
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
            className="btn-primary inline-flex items-center gap-1.5 w-fit"
            onClick={() => setCreating(true)}
          >
            <FiPlus size={16} /> Ongeza Kanisa
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {visible.map((c) => {
          const staff = users.filter((u) => u.churchId === c.id);
          return (
            <div
              key={c.id}
              className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
                    <FiHome size={18} />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800">{c.name}</div>
                    <div className="text-xs text-slate-500">{c.code}</div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                    c.status === "ACTIVE"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-red-50 text-red-700 border-red-200"
                  }`}
                >
                  {c.status === "ACTIVE" ? "Hai" : "Isiyo hai"}
                </span>
              </div>

              <div className="mt-3 space-y-1 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <FiMapPin size={11} /> {c.address || "—"}
                </div>
                <div className="flex items-center gap-1.5">
                  <FiPhone size={11} /> {c.phone || "—"}
                </div>
                <div className="flex items-center gap-1.5">
                  <FiMail size={11} /> {c.email || "—"}
                </div>
                <div className="flex items-center gap-1.5">
                  <FiUser size={11} /> {staff.length} watumiaji
                </div>
              </div>

              {isAdmin && (
                <div className="mt-3 flex gap-1">
                  <button
                    className="btn inline-flex items-center gap-1 text-xs"
                    onClick={() => setEditing(c)}
                  >
                    <FiEdit size={12} /> Hariri
                  </button>
                  <button
                    className="btn inline-flex items-center gap-1 text-xs text-red-600"
                    onClick={() => setDeleting(c)}
                  >
                    <FiTrash2 size={12} /> Futa
                  </button>
                </div>
              )}
              {!isAdmin && (
                <div className="mt-3 flex items-center gap-1 text-[10px] text-slate-400">
                  <FiLock size={10} /> Huwezi kubadilisha kanisa lingine
                </div>
              )}
            </div>
          );
        })}
      </div>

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

      {deleting && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-4">
            <h3 className="font-semibold text-slate-800 mb-2">Futa kanisa?</h3>
            <p className="text-sm text-slate-600 mb-4">
              {deleting.name} itafutwa. Watumiaji wake hawataweza kuingia. Una uhakika?
            </p>
            <div className="flex justify-end gap-2">
              <button className="btn" onClick={() => setDeleting(null)}>
                Ghairi
              </button>
              <button
                className="btn-danger inline-flex items-center gap-1"
                onClick={confirmDelete}
              >
                <FiTrash2 size={14} /> Futa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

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
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 sticky top-0 bg-white">
          <h3 className="font-semibold text-slate-800">
            {isNew ? "Ongeza Kanisa" : "Hariri Kanisa"}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-100 text-slate-500"
          >
            <FiX size={18} />
          </button>
        </div>
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Jina la Kanisa *</span>
            <input
              className="input mt-1"
              value={f.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Code *</span>
            <input
              className="input mt-1"
              value={f.code}
              onChange={(e) => set("code", e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Anwani</span>
            <input
              className="input mt-1"
              value={f.address}
              onChange={(e) => set("address", e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Simu</span>
            <input
              className="input mt-1"
              value={f.phone ?? ""}
              onChange={(e) => set("phone", e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Email</span>
            <input
              type="email"
              className="input mt-1"
              value={f.email ?? ""}
              onChange={(e) => set("email", e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Akaunti ya SEC</span>
            <input
              className="input mt-1"
              value={f.secAccount}
              onChange={(e) => set("secAccount", e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Hali</span>
            <select
              className="input mt-1"
              value={f.status}
              onChange={(e) => set("status", e.target.value as "ACTIVE" | "INACTIVE")}
            >
              <option value="ACTIVE">Hai</option>
              <option value="INACTIVE">Isiyo hai</option>
            </select>
          </label>
        </div>
        <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-100">
          <button className="btn inline-flex items-center gap-1" onClick={onClose}>
            <FiX size={14} /> Ghairi
          </button>
          <button
            className="btn-primary inline-flex items-center gap-1 disabled:opacity-50"
            disabled={!canSave}
            onClick={() => onSave(f)}
          >
            <FiSave size={14} /> {isNew ? "Ongeza" : "Hifadhi"}
          </button>
        </div>
      </div>
    </div>
  );
}