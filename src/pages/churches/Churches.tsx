import { useEffect,  useState } from "react";
import {
  FiHome, FiPlus, FiEdit, FiTrash2, FiMapPin, FiMail,
  FiPhone, FiUser, FiX, FiSave, FiEye, FiAlertCircle,
  FiRefreshCw, FiLoader, FiInfo,
} from "react-icons/fi";
import { api } from "../../lib/api";

// ============================================================
// TYPES
// ============================================================
type Mtaa = {
  id: string;
  name: string;
  district: string;
};

type Church = {
  id: string;
  mtaa: string;
  mtaa_name: string;
  name: string;
  code: string;
  address: string;
  phone: string;
  email: string;
  sec_account: string;
  logo_url: string;
  status: "ACTIVE" | "INACTIVE";
  created_at: string;
  updated_at: string;
};

type User = {
  id: string;
  church: string | null;
  name: string;
  role: string;
};

// ============================================================
// MAIN COMPONENT
// ============================================================
export default function Churches() {
  const [churches, setChurches] = useState<Church[]>([]);
  const [mtaas, setMtaas] = useState<Mtaa[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");

  const [editing, setEditing] = useState<Church | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Church | null>(null);
  const [viewing, setViewing] = useState<Church | null>(null);

  // ============================================================
  // LOAD
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");

    try {
      const [c, m, u] = await Promise.allSettled([
        api.get("/churches/"),
        api.get("/mtaa/"),
        api.get("/users/").catch(() => ({ data: [] as User[] })),
      ]);

      if (c.status === "fulfilled") {
        setChurches(c.value.data || []);
      } else {
        setChurches([]);
        setErr("Imeshindwa kupakia makanisa.");
      }

      if (m.status === "fulfilled") {
        setMtaas(m.value.data || []);
      } else {
        setMtaas([]);
      }

      if (u.status === "fulfilled" && u.value?.data) {
        setUsers(u.value.data || []);
      } else {
        setUsers([]);
      }
    } catch (e: any) {
      setErr(e?.message || "Hitilafu isiyojulikana.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================================================
  // SAVE (create / update)
  // ============================================================
  const save = async (payload: Partial<Church>) => {
    setErr("");
    try {
      if (editing) {
        await api.put(`/churches/${editing.id}/`, payload);
      } else {
        await api.post("/churches/", payload);
      }
      setCreating(false);
      setEditing(null);
      await load(true);
    } catch (e: any) {
      const detail =
        e?.response?.data?.detail ||
        JSON.stringify(e?.response?.data) ||
        "Imeshindwa kuhifadhi kanisa.";
      setErr(detail);
    }
  };

  // ============================================================
  // DELETE
  // ============================================================
  const confirmDelete = async () => {
    if (!deleting) return;
    setErr("");
    try {
      await api.delete(`/churches/${deleting.id}/`);
      setDeleting(null);
      if (viewing?.id === deleting.id) setViewing(null);
      await load(true);
    } catch (e: any) {
      const detail =
        e?.response?.data?.detail ||
        "Imeshindwa kufuta kanisa.";
      setErr(detail);
    }
  };

  // ============================================================
  // HELPERS
  // ============================================================
  const staffCount = (churchId: string) =>
    users.filter((u) => u.church === churchId).length;

  const currentMtaa = mtaas[0];

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiHome size={22} />
          </div>
          <div>
            <h1 className="page-title mb-0">
              Makanisa {currentMtaa ? `ya ${currentMtaa.name}` : ""}
            </h1>
            <p className="text-xs text-slate-500">
              {churches.length} kanisa · {users.length} watumiaji
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs"
          >
            <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            className="btn-primary inline-flex items-center gap-1.5"
            onClick={() => setCreating(true)}
            disabled={mtaas.length === 0}
          >
            <FiPlus size={16} /> Ongeza Kanisa
          </button>
        </div>
      </div>

      {/* NO MTAA WARNING */}
      {mtaas.length === 0 && !loading && (
        <div className="flex items-start gap-2 bg-amber-50 text-amber-800 text-sm px-3 py-2 rounded-lg border border-amber-200">
          <FiInfo size={16} className="mt-0.5 shrink-0" />
          <span>
            Hakuna Mtaa bado. Nenda kwenye ukurasa wa{" "}
            <a href="/mtaa" className="font-semibold underline">
              Mtaa
            </a>{" "}
            kuunda mmoja kwanza.
          </span>
        </div>
      )}

      {/* ERROR */}
      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-slate-400">
            <FiLoader className="animate-spin mx-auto mb-2" size={24} />
            Inapakia makanisa...
          </div>
        ) : churches.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <FiHome size={28} className="mx-auto mb-2 text-slate-300" />
            Hakuna kanisa lililosajiliwa bado.
            {mtaas.length > 0 && (
              <div className="mt-2">
                <button
                  onClick={() => setCreating(true)}
                  className="btn-primary inline-flex items-center gap-1 text-xs"
                >
                  <FiPlus size={14} /> Ongeza Kanisa la Kwanza
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-brand-50 text-left">
                <tr>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Na.</th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Kanisa</th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Anwani</th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Mawasiliano</th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Watumiaji</th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Hali</th>
                  <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">Vitendo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {churches.map((c, index) => (
                  <tr key={c.id} className="hover:bg-brand-50/50">
                    <td className="p-3 text-slate-500">{index + 1}</td>
                    <td className="p-3">
                      <div className="font-semibold text-slate-800">{c.name}</div>
                      <div className="text-xs text-slate-500">Code: {c.code}</div>
                    </td>
                    <td className="p-3 text-slate-600 min-w-[150px]">
                      <div className="flex items-center gap-1.5">
                        <FiMapPin size={12} className="shrink-0 text-slate-400" />
                        <span>{c.address || "—"}</span>
                      </div>
                    </td>
                    <td className="p-3 text-slate-600 min-w-[170px]">
                      <div className="flex items-center gap-1.5">
                        <FiPhone size={12} className="shrink-0 text-slate-400" />
                        <span>{c.phone || "—"}</span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <FiMail size={12} className="shrink-0 text-slate-400" />
                        <span>{c.email || "—"}</span>
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <FiUser size={13} />
                        {staffCount(c.id)}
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
                          onClick={() => setViewing(c)}
                        >
                          <FiEye size={13} />
                          <span className="hidden lg:inline">Angalia</span>
                        </button>
                        <button
                          type="button"
                          className="btn inline-flex items-center gap-1 text-xs"
                          onClick={() => setEditing(c)}
                        >
                          <FiEdit size={13} />
                          <span className="hidden lg:inline">Hariri</span>
                        </button>
                        <button
                          type="button"
                          className="btn inline-flex items-center gap-1 text-xs text-red-600"
                          onClick={() => setDeleting(c)}
                        >
                          <FiTrash2 size={13} />
                          <span className="hidden lg:inline">Futa</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* VIEW MODAL */}
      {viewing && (
        <ChurchDetailsModal
          church={viewing}
          userCount={staffCount(viewing.id)}
          onClose={() => setViewing(null)}
          onEdit={() => {
            setEditing(viewing);
            setViewing(null);
          }}
        />
      )}

      {/* CREATE / EDIT MODAL */}
      {(creating || editing) && (
        <ChurchForm
          initial={
            editing ?? {
              id: "",
              mtaa: mtaas[0]?.id || "",
              mtaa_name: mtaas[0]?.name || "",
              name: "",
              code: "",
              address: "",
              phone: "",
              email: "",
              sec_account: "",
              logo_url: "",
              status: "ACTIVE",
              created_at: "",
              updated_at: "",
            }
          }
          mtaas={mtaas}
          isNew={!editing}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSave={save}
        />
      )}

      {/* DELETE CONFIRM */}
      {deleting && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <h3 className="font-semibold text-slate-800">Thibitisha kufuta kanisa</h3>
              <button onClick={() => setDeleting(null)} className="p-1 rounded hover:bg-slate-100 text-slate-500">
                <FiX size={18} />
              </button>
            </div>
            <div className="p-4">
              <p className="text-sm text-slate-600">
                Kanisa <strong>{deleting.name}</strong> litafutwa. Watumiaji wake
                hawataweza kuingia. Una uhakika?
              </p>
            </div>
            <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-100">
              <button className="btn" onClick={() => setDeleting(null)}>Ghairi</button>
              <button className="btn-danger inline-flex items-center gap-1" onClick={confirmDelete}>
                <FiTrash2 size={14} /> Futa Kanisa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// VIEW MODAL
// ============================================================
function ChurchDetailsModal({
  church, userCount, onClose, onEdit,
}: {
  church: Church;
  userCount: number;
  onClose: () => void;
  onEdit: () => void;
}) {
  const details: Array<[string, string]> = [
    ["Jina la Kanisa", church.name || "—"],
    ["Code", church.code || "—"],
    ["Anwani", church.address || "—"],
    ["Simu", church.phone || "—"],
    ["Barua Pepe", church.email || "—"],
    ["Akaunti ya SEC", church.sec_account || "—"],
    ["Mtaa", church.mtaa_name || "—"],
    ["Hali", church.status === "ACTIVE" ? "Hai" : "Isiyo hai"],
    ["Watumiaji", String(userCount)],
    ["ID", church.id],
    ["Tarehe ya Usajili", formatDateTime(church.created_at)],
    ["Ilisasishwa", formatDateTime(church.updated_at)],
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
              <h3 className="font-semibold text-slate-800">Taarifa za Kanisa</h3>
              <p className="text-xs text-slate-500">{church.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-100 text-slate-500">
            <FiX size={19} />
          </button>
        </div>
        <div className="p-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {details.map(([label, value]) => (
              <div key={label} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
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
          <button className="btn" onClick={onClose}>Funga</button>
          <button className="btn-primary inline-flex items-center gap-1" onClick={onEdit}>
            <FiEdit size={14} /> Hariri
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// CREATE / EDIT FORM
// ============================================================
function ChurchForm({
  initial, mtaas, isNew, onClose, onSave,
}: {
  initial: Church;
  mtaas: Mtaa[];
  isNew: boolean;
  onClose: () => void;
  onSave: (payload: Partial<Church>) => void;
}) {
  const [f, setF] = useState<Church>(initial);

  const set = <K extends keyof Church>(k: K, v: Church[K]) =>
    setF((x) => ({ ...x, [k]: v }));

  const canSave = f.name.trim() && f.code.trim() && f.mtaa;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 sticky top-0 bg-white z-10">
          <h3 className="font-semibold text-slate-800">
            {isNew ? "Ongeza Kanisa" : "Hariri Kanisa"}
          </h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-100 text-slate-500">
            <FiX size={18} />
          </button>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block md:col-span-2">
            <span className="text-xs font-medium text-slate-600">Mtaa *</span>
            <select
              className="input mt-1"
              value={f.mtaa}
              onChange={(e) => set("mtaa", e.target.value)}
            >
              {mtaas.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} · {m.district}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">Jina la Kanisa *</span>
            <input className="input mt-1" value={f.name} onChange={(e) => set("name", e.target.value)} />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">Code *</span>
            <input className="input mt-1" value={f.code} onChange={(e) => set("code", e.target.value)} placeholder="KWM-01" />
          </label>

          <label className="block md:col-span-2">
            <span className="text-xs font-medium text-slate-600">Anwani</span>
            <input className="input mt-1" value={f.address} onChange={(e) => set("address", e.target.value)} />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">Simu</span>
            <input className="input mt-1" value={f.phone} onChange={(e) => set("phone", e.target.value)} />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">Email</span>
            <input type="email" className="input mt-1" value={f.email} onChange={(e) => set("email", e.target.value)} />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">Akaunti ya SEC</span>
            <input className="input mt-1" value={f.sec_account} onChange={(e) => set("sec_account", e.target.value)} />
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
            onClick={() =>
              onSave({
                mtaa: f.mtaa,
                name: f.name.trim(),
                code: f.code.trim(),
                address: f.address,
                phone: f.phone,
                email: f.email,
                sec_account: f.sec_account,
                status: f.status,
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

// ============================================================
// HELPERS
// ============================================================
function formatDateTime(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}