import { useEffect, useMemo, useRef, useState } from "react";
import {
  FiUsers, FiUserPlus, FiSearch, FiEye, FiEdit, FiTrash2,
  FiCheckCircle, FiXCircle, FiKey, FiMail, FiPhone,
  FiMapPin, FiUser, FiShield, FiCalendar, FiX, FiUpload,
  FiSave, FiAlertTriangle, FiDroplet, FiRefreshCw, FiLoader,
  FiAlertCircle, FiInfo,
} from "react-icons/fi";
import { api } from "../../lib/api";

// ============================================================
// TYPES
// ============================================================
type UserRole =
  | "MCHUNGAJI"
  | "MZEE_KIONGOZI"
  | "MHAZINI"
  | "MKUU_WA_UWAKILI";

type UserStatus = "ACTIVE" | "INACTIVE" | "PENDING";

type Church = {
  id: string;
  name: string;
  code: string;
};

type User = {
  id: string;
  mtaa: string;
  church: string | null;
  church_name: string | null;
  username: string;
  name: string;
  role: UserRole;
  role_display: string;
  email: string;
  phone: string;
  address: string;
  baptized: boolean;
  baptism_date: string | null;
  profile_picture: string;
  status: UserStatus;
  notes: string;
  created_at: string;
  updated_at: string;
};

// ============================================================
// ROLE LABELS
// ============================================================
const ROLES: UserRole[] = ["MCHUNGAJI", "MZEE_KIONGOZI", "MHAZINI", "MKUU_WA_UWAKILI"];
const ROLE_LABEL: Record<UserRole, string> = {
  MCHUNGAJI: "Mchungaji",
  MZEE_KIONGOZI: "Mzee Kiongozi",
  MHAZINI: "Mhazini",
  MKUU_WA_UWAKILI: "Mkuu wa Uwakili",
};

// ============================================================
// EMPTY FORM
// ============================================================
const emptyUser = (churchId: string, mtaaId: string): User => ({
  id: "",
  mtaa: mtaaId,
  church: churchId || null,
  church_name: null,
  username: "",
  name: "",
  role: "MHAZINI",
  role_display: "",
  email: "",
  phone: "",
  address: "",
  baptized: false,
  baptism_date: null,
  profile_picture: "",
  status: "ACTIVE",
  notes: "",
  created_at: "",
  updated_at: "",
});

// ============================================================
// MAIN
// ============================================================
export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [churches, setChurches] = useState<Church[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | UserRole>("");
  const [statusFilter, setStatusFilter] = useState<"" | UserStatus>("");

  const [viewing, setViewing] = useState<User | null>(null);
  const [editing, setEditing] = useState<User | null>(null);
  const [creating, setCreating] = useState(false);
  const [resetting, setResetting] = useState<User | null>(null);
  const [deleting, setDeleting] = useState<User | null>(null);

  // ============================================================
  // LOAD
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");
    setWarnings([]);

    try {
      const [u, c] = await Promise.allSettled([
        api.get("/users/"),
        api.get("/churches/"),
      ]);

      if (u.status === "fulfilled") {
        const list = Array.isArray(u.value.data)
          ? u.value.data
          : u.value.data?.results || [];
        setUsers(list);
      } else {
        setUsers([]);
        setWarnings(["Watumiaji hawakupatikana."]);
      }

      if (c.status === "fulfilled") {
        const list = Array.isArray(c.value.data)
          ? c.value.data
          : c.value.data?.results || [];
        setChurches(list);
      } else {
        setChurches([]);
      }
    } catch (e: any) {
      setErr(e?.message || "Imeshindwa kupakia watumiaji.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // ============================================================
  // FILTER
  // ============================================================
  const filtered = useMemo(() => {
    return users.filter((u) => {
      const matchQ =
        !q ||
        (u.name || "").toLowerCase().includes(q.toLowerCase()) ||
        (u.username || "").toLowerCase().includes(q.toLowerCase()) ||
        (u.email || "").toLowerCase().includes(q.toLowerCase()) ||
        (u.phone || "").includes(q);
      const matchRole = !roleFilter || u.role === roleFilter;
      const matchStatus = !statusFilter || u.status === statusFilter;
      return matchQ && matchRole && matchStatus;
    });
  }, [users, q, roleFilter, statusFilter]);

  // ============================================================
  // HELPERS
  // ============================================================
  const getChurchName = (id: string | null) => {
    if (!id) return "Mtaa";
    return churches.find((c) => c.id === id)?.name ?? "Mtaa";
  };

  // ============================================================
  // SAVE (create / update)
  // ============================================================
  const saveCreate = async (payload: Partial<User> & { password?: string }) => {
    setErr("");
    try {
      await api.post("/users/", payload);
      setCreating(false);
      await load(true);
    } catch (e: any) {
      const detail =
        e?.response?.data?.detail ||
        JSON.stringify(e?.response?.data) ||
        "Imeshindwa kuhifadhi mtumiaji.";
      setErr(detail);
    }
  };

  const saveEdit = async (payload: Partial<User> & { id: string }) => {
    setErr("");
    try {
      await api.put(`/users/${payload.id}/`, payload);
      setEditing(null);
      await load(true);
    } catch (e: any) {
      const detail =
        e?.response?.data?.detail ||
        JSON.stringify(e?.response?.data) ||
        "Imeshindwa kuhifadhi mabadiliko.";
      setErr(detail);
    }
  };

  const toggleActive = async (u: User) => {
    const nextStatus: UserStatus = u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    try {
      await api.patch(`/users/${u.id}/`, { status: nextStatus });
      await load(true);
    } catch (e: any) {
      setErr(e?.response?.data?.detail || "Imeshindwa kubadilisha hali.");
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      // Soft delete — weka INACTIVE
      await api.patch(`/users/${deleting.id}/`, { status: "INACTIVE" });
      setDeleting(null);
      await load(true);
    } catch (e: any) {
      setErr(e?.response?.data?.detail || "Imeshindwa kufuta.");
    }
  };

  const resetPassword = async (u: User, pwd: string) => {
    try {
      await api.post("/auth/change-password/", {
        current_password: "",
        new_password: pwd,
      });
      setResetting(null);
      await load(true);
    } catch (e: any) {
      setErr(e?.response?.data?.detail || "Imeshindwa kubadilisha neno la siri.");
    }
  };

  // ============================================================
  // LOADING
  // ============================================================
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia watumiaji...
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiUsers className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">Watumiaji</h1>
            <p className="text-xs text-slate-500">
              {filtered.length} / {users.length} watumiaji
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
            className="btn-primary inline-flex items-center gap-1.5"
            onClick={() => setCreating(true)}
          >
            <FiUserPlus size={16} /> Sajili Mtumiaji
          </button>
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

      {/* FILTERS */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col lg:flex-row gap-2">
        <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
          <FiSearch className="text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tafuta jina, username, email, simu..."
            className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
          />
        </div>
        <select
          className="input lg:max-w-[180px]"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as any)}
        >
          <option value="">Roles zote</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>{ROLE_LABEL[r]}</option>
          ))}
        </select>
        <select
          className="input lg:max-w-[160px]"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
        >
          <option value="">Hali zote</option>
          <option value="ACTIVE">Hai</option>
          <option value="INACTIVE">Isiyo hai</option>
          <option value="PENDING">Inasubiri</option>
        </select>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Mtumiaji</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Kanisa</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Mawasiliano</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Ruhusa</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Hali</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Vitendo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((u) => (
              <tr key={u.id} className="hover:bg-brand-50/50">
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <Avatar user={u} size={36} />
                    <div>
                      <div className="font-medium text-slate-800">{u.name || "—"}</div>
                      <div className="text-xs text-slate-500">@{u.username}</div>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-xs text-slate-600">
                  {u.church_name || getChurchName(u.church)}
                </td>
                <td className="p-3 text-xs text-slate-600">
                  <div className="flex items-center gap-1"><FiMail size={11} /> {u.email || "—"}</div>
                  <div className="flex items-center gap-1 mt-0.5"><FiPhone size={11} /> {u.phone || "—"}</div>
                </td>
                <td className="p-3 text-xs">{ROLE_LABEL[u.role]}</td>
                <td className="p-3">
                  <StatusBadge status={u.status} baptized={u.baptized} />
                </td>
                <td className="p-3">
                  <div className="flex items-center justify-end gap-1">
                    <IconBtn title="Tazama" onClick={() => setViewing(u)}>
                      <FiEye size={14} />
                    </IconBtn>
                    <IconBtn title="Hariri" onClick={() => setEditing(u)}>
                      <FiEdit size={14} />
                    </IconBtn>
                    <IconBtn title="Weka neno la siri jipya" onClick={() => setResetting(u)}>
                      <FiKey size={14} />
                    </IconBtn>
                    <IconBtn
                      title={u.status === "ACTIVE" ? "Zima" : "Amilisha"}
                      onClick={() => toggleActive(u)}
                    >
                      {u.status === "ACTIVE" ? <FiXCircle size={14} /> : <FiCheckCircle size={14} />}
                    </IconBtn>
                    <IconBtn title="Futa (soft)" onClick={() => setDeleting(u)} danger>
                      <FiTrash2 size={14} />
                    </IconBtn>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="p-10 text-center text-slate-400">
                  Hakuna watumiaji wanaolingana na vichujio.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* MODALS */}
      {viewing && <ViewModal user={viewing} churchName={getChurchName(viewing.church)} onClose={() => setViewing(null)} />}

      {(creating || editing) && (
        <UserFormModal
          user={editing ?? emptyUser("", "")}
          churches={churches}
          isNew={creating}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSave={(payload) => (creating ? saveCreate(payload) : saveEdit(payload as any))}
        />
      )}

      {resetting && (
        <ResetPasswordModal
          user={resetting}
          onClose={() => setResetting(null)}
          onSave={(pwd) => resetPassword(resetting, pwd)}
        />
      )}

      {deleting && (
        <ConfirmModal
          title="Futa mtumiaji?"
          message={`${deleting.name} atawekwa kama "Hana uhai" (soft delete).`}
          onCancel={() => setDeleting(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}

// ============================================================
// SMALL COMPONENTS
// ============================================================
function Avatar({ user, size = 36 }: { user: User; size?: number }) {
  if (user.profile_picture) {
    return (
      <img
        src={user.profile_picture}
        alt={user.name}
        style={{ width: size, height: size }}
        className="rounded-full object-cover border border-slate-200"
      />
    );
  }
  const initials = (user.name || user.username || "?")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold"
    >
      {initials}
    </div>
  );
}

function StatusBadge({ status, baptized }: { status: UserStatus; baptized: boolean }) {
  const map: Record<UserStatus, string> = {
    ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
    INACTIVE: "bg-red-50 text-red-700 border-red-200",
    PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  };
  const labels: Record<UserStatus, string> = {
    ACTIVE: "Hai",
    INACTIVE: "Isiyo hai",
    PENDING: "Inasubiri",
  };
  return (
    <div className="flex flex-col gap-1">
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border w-fit ${map[status]}`}>
        {status === "ACTIVE" ? <FiCheckCircle size={11} /> :
         status === "INACTIVE" ? <FiXCircle size={11} /> :
         <FiAlertTriangle size={11} />}
        {labels[status]}
      </span>
      {baptized && (
        <span className="inline-flex items-center gap-1 text-[10px] text-blue-700">
          <FiDroplet size={10} /> Amebatizwa
        </span>
      )}
    </div>
  );
}

function IconBtn({
  children, title, onClick, danger,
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

// ============================================================
// VIEW MODAL
// ============================================================
function ViewModal({
  user, churchName, onClose,
}: {
  user: User;
  churchName: string;
  onClose: () => void;
}) {
  return (
    <Modal title="Taarifa za Mtumiaji" onClose={onClose}>
      <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
        <Avatar user={user} size={64} />
        <div>
          <div className="text-lg font-semibold text-slate-800">{user.name || "—"}</div>
          <div className="text-sm text-slate-500">@{user.username}</div>
          <StatusBadge status={user.status} baptized={user.baptized} />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 text-sm">
        <Detail icon={<FiShield size={14} />} label="Ruhusa" value={ROLE_LABEL[user.role]} />
        <Detail icon={<FiUser size={14} />} label="Kanisa" value={churchName} />
        <Detail icon={<FiMail size={14} />} label="Email" value={user.email || "—"} />
        <Detail icon={<FiPhone size={14} />} label="Simu" value={user.phone || "—"} />
        <Detail icon={<FiMapPin size={14} />} label="Anwani" value={user.address || "—"} />
        <Detail icon={<FiDroplet size={14} />} label="Amebatizwa" value={user.baptized ? "Ndiyo" : "Hapana"} />
        <Detail icon={<FiCalendar size={14} />} label="Tarehe ya ubatizo" value={user.baptism_date || "—"} />
        <Detail
          icon={<FiUser size={14} />}
          label="Alisajiliwa"
          value={user.created_at ? new Date(user.created_at).toLocaleDateString("sw-TZ") : "—"}
        />
      </div>
    </Modal>
  );
}

function Detail({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-slate-500 flex items-center gap-1">{icon} {label}</div>
      <div className="font-medium text-slate-800 mt-0.5 break-words">{value}</div>
    </div>
  );
}

// ============================================================
// FORM MODAL
// ============================================================
function UserFormModal({
  user, churches, isNew, onClose, onSave,
}: {
  user: User;
  churches: Church[];
  isNew: boolean;
  onClose: () => void;
  onSave: (payload: Partial<User> & { password?: string }) => void;
}) {
  const [form, setForm] = useState<User>(user);
  const [password, setPassword] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof User>(k: K, v: User[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const onPicture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => set("profile_picture", reader.result as string);
    reader.readAsDataURL(f);
  };

  const canSave =
    form.name.trim() && form.username.trim() && (isNew ? password.trim() : true);

  const submit = () => {
    const payload: any = {
      mtaa: form.mtaa,
      church: form.church,
      username: form.username.toLowerCase().trim(),
      name: form.name.trim(),
      role: form.role,
      email: form.email,
      phone: form.phone,
      address: form.address,
      baptized: form.baptized,
      baptism_date: form.baptism_date || null,
      profile_picture: form.profile_picture,
      status: form.status,
      notes: form.notes,
    };
    if (isNew) {
      payload.password = password;
    }
    if (!isNew && form.id) {
      payload.id = form.id;
    }
    onSave(payload);
  };

  return (
    <Modal title={isNew ? "Sajili Mtumiaji" : "Hariri Mtumiaji"} onClose={onClose} wide>
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Avatar user={form} size={72} />
          <div>
            <button
              type="button"
              className="btn inline-flex items-center gap-1"
              onClick={() => fileRef.current?.click()}
            >
              <FiUpload size={14} /> Pakia Picha
            </button>
            {form.profile_picture && (
              <button
                type="button"
                className="btn ml-2 text-red-600"
                onClick={() => set("profile_picture", "")}
              >
                Ondoa
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={onPicture}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="Jina Kamili *">
            <input className="input" value={form.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Username *">
            <input className="input" value={form.username} onChange={(e) => set("username", e.target.value.toLowerCase())} />
          </Field>

          {isNew && (
            <Field label="Neno la Siri *">
              <input
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
          )}

          <Field label="Ruhusa (Role)">
            <select className="input" value={form.role} onChange={(e) => set("role", e.target.value as UserRole)}>
              {ROLES.map((r) => (
                <option key={r} value={r}>{ROLE_LABEL[r]}</option>
              ))}
            </select>
          </Field>

          <Field label="Kanisa">
            <select
              className="input"
              value={form.church ?? ""}
              onChange={(e) => set("church", e.target.value || null)}
            >
              <option value="">— Mtaa (Mchungaji Mkuu) —</option>
              {churches.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>

          <Field label="Email">
            <input type="email" className="input" value={form.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <Field label="Simu">
            <input className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>
          <Field label="Anwani">
            <input className="input" value={form.address} onChange={(e) => set("address", e.target.value)} />
          </Field>

          <Field label="Hali">
            <select className="input" value={form.status} onChange={(e) => set("status", e.target.value as UserStatus)}>
              <option value="ACTIVE">Hai</option>
              <option value="INACTIVE">Isiyo hai</option>
              <option value="PENDING">Inasubiri</option>
            </select>
          </Field>

          <Field label="Amebatizwa?">
            <select
              className="input"
              value={form.baptized ? "yes" : "no"}
              onChange={(e) => set("baptized", e.target.value === "yes")}
            >
              <option value="no">Hapana</option>
              <option value="yes">Ndiyo</option>
            </select>
          </Field>

          {form.baptized && (
            <Field label="Tarehe ya Ubatizo">
              <input
                type="date"
                className="input"
                value={form.baptism_date ?? ""}
                onChange={(e) => set("baptism_date", e.target.value || null)}
              />
            </Field>
          )}
        </div>

        <Field label="Maelezo ya ziada">
          <textarea
            className="input min-h-[70px]"
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
        </Field>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <button className="btn inline-flex items-center gap-1" onClick={onClose}>
            <FiX size={14} /> Ghairi
          </button>
          <button
            className="btn-primary inline-flex items-center gap-1 disabled:opacity-50"
            onClick={submit}
            disabled={!canSave}
          >
            <FiSave size={14} /> {isNew ? "Sajili" : "Hifadhi"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ============================================================
// RESET PASSWORD
// ============================================================
function ResetPasswordModal({
  user, onClose, onSave,
}: {
  user: User;
  onClose: () => void;
  onSave: (pwd: string) => void;
}) {
  const [pwd, setPwd] = useState("");
  const [confirm, setConfirm] = useState("");
  const canSave = pwd.length >= 4 && pwd === confirm;

  return (
    <Modal title={`Weka Neno la Siri Jipya — ${user.name}`} onClose={onClose}>
      <div className="space-y-3">
        <Field label="Neno Jipya la Siri">
          <input type="password" className="input" value={pwd} onChange={(e) => setPwd(e.target.value)} />
        </Field>
        <Field label="Rudia Neno la Siri">
          <input type="password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        {pwd && confirm && pwd !== confirm && (
          <p className="text-xs text-red-600">Maneno ya siri hayafanani.</p>
        )}
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <button className="btn" onClick={onClose}>Ghairi</button>
          <button className="btn-primary disabled:opacity-50" disabled={!canSave} onClick={() => onSave(pwd)}>
            Badilisha
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ============================================================
// CONFIRM
// ============================================================
function ConfirmModal({
  title, message, onCancel, onConfirm,
}: {
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal title={title} onClose={onCancel}>
      <p className="text-sm text-slate-600 mb-4">{message}</p>
      <div className="flex justify-end gap-2">
        <button className="btn" onClick={onCancel}>Ghairi</button>
        <button className="btn-danger inline-flex items-center gap-1" onClick={onConfirm}>
          <FiTrash2 size={14} /> Futa
        </button>
      </div>
    </Modal>
  );
}

// ============================================================
// BASE MODAL + FIELD
// ============================================================
function Modal({
  title, onClose, children, wide,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className={`bg-white rounded-xl shadow-xl border border-slate-200 w-full ${wide ? "max-w-3xl" : "max-w-lg"} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 sticky top-0 bg-white">
          <h3 className="font-semibold text-slate-800">{title}</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-100 text-slate-500">
            <FiX size={18} />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-slate-600">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}