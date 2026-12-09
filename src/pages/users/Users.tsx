
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type ChangeEvent,
} from "react";

import {
  FiUsers,
  FiUserPlus,
  FiSearch,
  FiEye,
  FiEdit,
  FiTrash2,
  FiCheckCircle,
  FiXCircle,
  FiKey,
  FiMail,
  FiPhone,
  FiMapPin,
  FiUser,
  FiShield,
  FiCalendar,
  FiX,
  FiUpload,
  FiSave,
  FiAlertTriangle,
  FiDroplet,
  FiRefreshCw,
  FiLoader,
  FiAlertCircle,
  FiInfo,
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

type UserPayload = Partial<User> & {
  id?: string;
  password?: string;
};

// ============================================================
// CONSTANTS
// ============================================================

const ROLES: UserRole[] = [
  "MCHUNGAJI",
  "MZEE_KIONGOZI",
  "MHAZINI",
  "MKUU_WA_UWAKILI",
];

const ROLE_LABEL: Record<UserRole, string> = {
  MCHUNGAJI: "Mchungaji",
  MZEE_KIONGOZI: "Mzee Kiongozi",
  MHAZINI: "Mhazini",
  MKUU_WA_UWAKILI: "Mkuu wa Uwakili",
};

const STATUS_LABEL: Record<UserStatus, string> = {
  ACTIVE: "Hai",
  INACTIVE: "Isiyo hai",
  PENDING: "Inasubiri",
};

// ============================================================
// HELPERS
// ============================================================

function getErrorMessage(error: any, fallback: string): string {
  const data = error?.response?.data;

  if (typeof data?.message === "string") {
    return data.message;
  }

  if (typeof data?.detail === "string") {
    return data.detail;
  }

  if (data?.errors) {
    const firstError = Object.values(data.errors).flat()[0];

    if (typeof firstError === "string") {
      return firstError;
    }
  }

  if (error?.response?.status === 401) {
    return "Session yako imeisha. Tafadhali ingia tena.";
  }

  if (error?.response?.status === 403) {
    return "Huna ruhusa ya kufanya operesheni hii.";
  }

  if (error?.response?.status === 404) {
    return "Taarifa uliyoitafuta haijapatikana.";
  }

  if (!error?.response) {
    return "Imeshindwa kuwasiliana na server. Hakikisha backend inaendelea kufanya kazi.";
  }

  return fallback;
}

function getList<T>(response: any): T[] {
  const data = response?.data;

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.results)) {
    return data.results;
  }

  return [];
}

// ============================================================
// EMPTY USER
// ============================================================

const emptyUser = (): User => ({
  id: "",
  mtaa: "",
  church: null,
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
// MAIN COMPONENT
// ============================================================

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [churches, setChurches] = useState<Church[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [err, setErr] = useState("");
  const [success, setSuccess] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  // Search and filters
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | UserRole>("");
  const [statusFilter, setStatusFilter] = useState<"" | UserStatus>("");

  // Modals
  const [viewing, setViewing] = useState<User | null>(null);
  const [editing, setEditing] = useState<User | null>(null);
  const [creating, setCreating] = useState(false);
  const [resetting, setResetting] = useState<User | null>(null);
  const [deleting, setDeleting] = useState<User | null>(null);

  // ============================================================
  // LOAD USERS AND CHURCHES
  // ============================================================

  const load = async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setErr("");
    setWarnings([]);

    try {
      const [usersResult, churchesResult] = await Promise.allSettled([
        api.get("/users/"),
        api.get("/churches/"),
      ]);

      if (usersResult.status === "fulfilled") {
        setUsers(getList<User>(usersResult.value));
      } else {
        setUsers([]);
        setWarnings(["Watumiaji hawakupatikana."]);
      }

      if (churchesResult.status === "fulfilled") {
        setChurches(getList<Church>(churchesResult.value));
      } else {
        setChurches([]);
        setWarnings((previous) => [
          ...previous,
          "Orodha ya makanisa haikupatikana.",
        ]);
      }
    } catch (error: any) {
      setErr(
        getErrorMessage(error, "Imeshindwa kupakia taarifa za watumiaji.")
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // ============================================================
  // FILTER USERS
  // ============================================================

  const filtered = useMemo(() => {
    return users.filter((user) => {
      const search = q.toLowerCase().trim();

      const matchSearch =
        !search ||
        (user.name || "").toLowerCase().includes(search) ||
        (user.username || "").toLowerCase().includes(search) ||
        (user.email || "").toLowerCase().includes(search) ||
        (user.phone || "").toLowerCase().includes(search);

      const matchRole =
        !roleFilter || user.role === roleFilter;

      const matchStatus =
        !statusFilter || user.status === statusFilter;

      return matchSearch && matchRole && matchStatus;
    });
  }, [users, q, roleFilter, statusFilter]);

  // ============================================================
  // CHURCH HELPER
  // ============================================================

  const getChurchName = (id: string | null) => {
    if (!id) return "Mtaa";

    return churches.find((church) => church.id === id)?.name || "Mtaa";
  };

  // ============================================================
  // CREATE USER
  // POST /api/users/
  // ============================================================

  const saveCreate = async (
    payload: UserPayload
  ) => {
    setErr("");
    setSuccess("");

    try {
      await api.post("/users/", payload);

      setCreating(false);
      setSuccess("Mtumiaji amesajiliwa kikamilifu.");

      await load(true);
    } catch (error: any) {
      setErr(
        getErrorMessage(error, "Imeshindwa kusajili mtumiaji.")
      );
    }
  };

  // ============================================================
  // UPDATE USER
  // PATCH /api/users/
  // ID IS SENT IN REQUEST BODY
  // ============================================================

  const saveEdit = async (
    payload: UserPayload & { id: string }
  ) => {
    setErr("");
    setSuccess("");

    try {
      await api.patch("/users/", {
        ...payload,
        id: payload.id,
      });

      setEditing(null);
      setSuccess("Taarifa za mtumiaji zimeboreshwa.");

      await load(true);
    } catch (error: any) {
      setErr(
        getErrorMessage(error, "Imeshindwa kuhifadhi mabadiliko.")
      );
    }
  };

  // ============================================================
  // ACTIVATE / DEACTIVATE USER
  // PATCH /api/users/
  // ============================================================

  const toggleActive = async (user: User) => {
    const nextStatus: UserStatus =
      user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    setErr("");
    setSuccess("");

    try {
      await api.patch("/users/", {
        id: user.id,
        status: nextStatus,
      });

      setSuccess(
        nextStatus === "ACTIVE"
          ? "Mtumiaji ameamshwa kikamilifu."
          : "Mtumiaji amezimwa kikamilifu."
      );

      await load(true);
    } catch (error: any) {
      setErr(
        getErrorMessage(error, "Imeshindwa kubadilisha hali ya mtumiaji.")
      );
    }
  };

  // ============================================================
  // SOFT DELETE USER
  // PATCH /api/users/
  // ============================================================

  const confirmDelete = async () => {
    if (!deleting) return;

    setErr("");
    setSuccess("");

    try {
      await api.patch("/users/", {
        id: deleting.id,
        status: "INACTIVE",
      });

      setDeleting(null);
      setSuccess("Mtumiaji amewekwa kwenye hali ya kutokuwa hai.");

      await load(true);
    } catch (error: any) {
      setErr(
        getErrorMessage(error, "Imeshindwa kumzuia mtumiaji.")
      );
    }
  };

  // ============================================================
  // RESET USER PASSWORD
  // PATCH /api/users/
  // ============================================================

  const resetPassword = async (user: User, password: string) => {
    setErr("");
    setSuccess("");

    try {
      await api.patch("/users/", {
        id: user.id,
        password,
      });

      setResetting(null);
      setSuccess("Neno la siri limebadilishwa kikamilifu.");
    } catch (error: any) {
      setErr(
        getErrorMessage(error, "Imeshindwa kubadilisha neno la siri.")
      );
    }
  };

  // ============================================================
  // CLOSE ALL MODALS
  // ============================================================

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
  };

  // ============================================================
  // LOADING SCREEN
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
            <h1 className="page-title mb-0">
              Watumiaji
            </h1>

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
            <FiRefreshCw
              size={14}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            className="btn-primary inline-flex items-center gap-1.5"
            onClick={() => {
              setErr("");
              setSuccess("");
              setCreating(true);
            }}
          >
            <FiUserPlus size={16} />
            Sajili Mtumiaji
          </button>

        </div>
      </div>

      {/* SUCCESS MESSAGE */}

      {success && (
        <div className="flex items-start gap-2 bg-emerald-50 text-emerald-700 text-sm px-3 py-2 rounded-lg border border-emerald-200">
          <FiCheckCircle size={16} className="mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* ERROR MESSAGE */}

      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* WARNINGS */}

      {warnings.length > 0 && (
        <div className="flex items-start gap-2 bg-amber-50 text-amber-800 text-sm px-3 py-2 rounded-lg border border-amber-200">
          <FiInfo size={16} className="mt-0.5 shrink-0" />

          <div>
            <div className="font-semibold">
              Baadhi ya taarifa hazikupatikana:
            </div>

            <ul className="list-disc list-inside mt-1 text-xs">
              {warnings.map((warning, index) => (
                <li key={index}>{warning}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* FILTERS */}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col lg:flex-row gap-2">

        <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
          <FiSearch className="text-slate-400" />

          <input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Tafuta jina, username, email, simu..."
            className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
          />
        </div>

        <select
          className="input lg:max-w-[180px]"
          value={roleFilter}
          onChange={(event) =>
            setRoleFilter(event.target.value as "" | UserRole)
          }
        >
          <option value="">Roles zote</option>

          {ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABEL[role]}
            </option>
          ))}
        </select>

        <select
          className="input lg:max-w-[160px]"
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as "" | UserStatus)
          }
        >
          <option value="">Hali zote</option>
          <option value="ACTIVE">Hai</option>
          <option value="INACTIVE">Isiyo hai</option>
          <option value="PENDING">Inasubiri</option>
        </select>

      </div>

      {/* USERS TABLE */}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">

        <table className="w-full text-sm">

          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                Mtumiaji
              </th>

              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                Kanisa
              </th>

              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                Mawasiliano
              </th>

              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                Ruhusa
              </th>

              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                Hali
              </th>

              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                Vitendo
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">

            {filtered.map((user) => (
              <tr
                key={user.id}
                className="hover:bg-brand-50/50"
              >

                {/* USER */}

                <td className="p-3">
                  <div className="flex items-center gap-2">

                    <Avatar user={user} size={36} />

                    <div>
                      <div className="font-medium text-slate-800">
                        {user.name || "—"}
                      </div>

                      <div className="text-xs text-slate-500">
                        @{user.username}
                      </div>
                    </div>

                  </div>
                </td>

                {/* CHURCH */}

                <td className="p-3 text-xs text-slate-600">
                  {user.church_name || getChurchName(user.church)}
                </td>

                {/* CONTACT */}

                <td className="p-3 text-xs text-slate-600">

                  <div className="flex items-center gap-1">
                    <FiMail size={11} />
                    {user.email || "—"}
                  </div>

                  <div className="flex items-center gap-1 mt-0.5">
                    <FiPhone size={11} />
                    {user.phone || "—"}
                  </div>

                </td>

                {/* ROLE */}

                <td className="p-3 text-xs">
                  {ROLE_LABEL[user.role] || user.role}
                </td>

                {/* STATUS */}

                <td className="p-3">
                  <StatusBadge
                    status={user.status}
                    baptized={user.baptized}
                  />
                </td>

                {/* ACTIONS */}

                <td className="p-3">
                  <div className="flex items-center justify-end gap-1">

                    <IconBtn
                      title="Tazama"
                      onClick={() => setViewing(user)}
                    >
                      <FiEye size={14} />
                    </IconBtn>

                    <IconBtn
                      title="Hariri"
                      onClick={() => setEditing(user)}
                    >
                      <FiEdit size={14} />
                    </IconBtn>

                    <IconBtn
                      title="Weka neno la siri jipya"
                      onClick={() => setResetting(user)}
                    >
                      <FiKey size={14} />
                    </IconBtn>

                    <IconBtn
                      title={
                        user.status === "ACTIVE"
                          ? "Zima"
                          : "Amilisha"
                      }
                      onClick={() => toggleActive(user)}
                    >
                      {user.status === "ACTIVE"
                        ? <FiXCircle size={14} />
                        : <FiCheckCircle size={14} />
                      }
                    </IconBtn>

                    <IconBtn
                      title="Futa (soft delete)"
                      onClick={() => setDeleting(user)}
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
                  className="p-10 text-center text-slate-400"
                >
                  Hakuna watumiaji wanaolingana na vichujio.
                </td>
              </tr>
            )}

          </tbody>

        </table>
      </div>

      {/* VIEW MODAL */}

      {viewing && (
        <ViewModal
          user={viewing}
          churchName={getChurchName(viewing.church)}
          onClose={() => setViewing(null)}
        />
      )}

      {/* CREATE / EDIT MODAL */}

      {(creating || editing) && (
        <UserFormModal
          key={editing?.id || "new-user"}
          user={editing ?? emptyUser()}
          churches={churches}
          isNew={creating}
          onClose={closeForm}
          onSave={(payload) => {
            if (creating) {
              saveCreate(payload);
            } else if (editing) {
              saveEdit({
                ...payload,
                id: editing.id,
              });
            }
          }}
        />
      )}

      {/* RESET PASSWORD MODAL */}

      {resetting && (
        <ResetPasswordModal
          user={resetting}
          onClose={() => setResetting(null)}
          onSave={(password) => resetPassword(resetting, password)}
        />
      )}

      {/* DELETE MODAL */}

      {deleting && (
        <ConfirmModal
          title="Futa mtumiaji?"
          message={`${deleting.name} atawekwa kwenye hali ya "Isiyo hai". Historia yake itahifadhiwa.`}
          onCancel={() => setDeleting(null)}
          onConfirm={confirmDelete}
        />
      )}

    </div>
  );
}

// ============================================================
// AVATAR
// ============================================================

function Avatar({
  user,
  size = 36,
}: {
  user: User;
  size?: number;
}) {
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
    .map((word) => word[0])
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

// ============================================================
// STATUS BADGE
// ============================================================

function StatusBadge({
  status,
  baptized,
}: {
  status: UserStatus;
  baptized: boolean;
}) {
  const styles: Record<UserStatus, string> = {
    ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
    INACTIVE: "bg-red-50 text-red-700 border-red-200",
    PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  };

  return (
    <div className="flex flex-col gap-1">

      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border w-fit ${styles[status] || styles.PENDING}`}
      >
        {status === "ACTIVE" ? (
          <FiCheckCircle size={11} />
        ) : status === "INACTIVE" ? (
          <FiXCircle size={11} />
        ) : (
          <FiAlertTriangle size={11} />
        )}

        {STATUS_LABEL[status] || status}
      </span>

      {baptized && (
        <span className="inline-flex items-center gap-1 text-[10px] text-blue-700">
          <FiDroplet size={10} />
          Amebatizwa
        </span>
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
  children: ReactNode;
  title: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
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
// VIEW USER MODAL
// ============================================================

function ViewModal({
  user,
  churchName,
  onClose,
}: {
  user: User;
  churchName: string;
  onClose: () => void;
}) {
  return (
    <Modal
      title="Taarifa za Mtumiaji"
      onClose={onClose}
    >

      <div className="flex items-center gap-3 pb-3 border-b border-slate-100">

        <Avatar user={user} size={64} />

        <div>
          <div className="text-lg font-semibold text-slate-800">
            {user.name || "—"}
          </div>

          <div className="text-sm text-slate-500">
            @{user.username}
          </div>

          <StatusBadge
            status={user.status}
            baptized={user.baptized}
          />
        </div>

      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 text-sm">

        <Detail
          icon={<FiShield size={14} />}
          label="Ruhusa"
          value={ROLE_LABEL[user.role] || user.role}
        />

        <Detail
          icon={<FiUser size={14} />}
          label="Kanisa"
          value={churchName}
        />

        <Detail
          icon={<FiMail size={14} />}
          label="Email"
          value={user.email || "—"}
        />

        <Detail
          icon={<FiPhone size={14} />}
          label="Simu"
          value={user.phone || "—"}
        />

        <Detail
          icon={<FiMapPin size={14} />}
          label="Anwani"
          value={user.address || "—"}
        />

        <Detail
          icon={<FiDroplet size={14} />}
          label="Amebatizwa"
          value={user.baptized ? "Ndiyo" : "Hapana"}
        />

        <Detail
          icon={<FiCalendar size={14} />}
          label="Tarehe ya ubatizo"
          value={user.baptism_date || "—"}
        />

        <Detail
          icon={<FiUser size={14} />}
          label="Alisajiliwa"
          value={
            user.created_at
              ? new Date(user.created_at).toLocaleDateString("sw-TZ")
              : "—"
          }
        />

      </div>

      {user.notes && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <div className="text-xs text-slate-500 font-medium">
            Maelezo ya ziada
          </div>

          <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">
            {user.notes}
          </p>
        </div>
      )}

    </Modal>
  );
}

// ============================================================
// DETAIL
// ============================================================

function Detail({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div>
      <div className="text-xs text-slate-500 flex items-center gap-1">
        {icon}
        {label}
      </div>

      <div className="font-medium text-slate-800 mt-0.5 break-words">
        {value}
      </div>
    </div>
  );
}

// ============================================================
// USER FORM MODAL
// ============================================================

function UserFormModal({
  user,
  churches,
  isNew,
  onClose,
  onSave,
}: {
  user: User;
  churches: Church[];
  isNew: boolean;
  onClose: () => void;
  onSave: (payload: UserPayload) => void;
}) {
  const [form, setForm] = useState<User>(user);
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof User>(
    key: K,
    value: User[K]
  ) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  // ==========================================================
  // PROFILE PICTURE
  // ==========================================================

  const onPicture = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Tafadhali chagua picha pekee.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Picha isizidi 2MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      set("profile_picture", reader.result as string);
    };

    reader.onerror = () => {
      alert("Imeshindwa kusoma picha.");
    };

    reader.readAsDataURL(file);
  };

  // ==========================================================
  // VALIDATION
  // ==========================================================

  const canSave =
    form.name.trim().length > 0 &&
    form.username.trim().length > 0 &&
    (isNew ? password.trim().length >= 4 : true);

  // ==========================================================
  // SUBMIT
  // ==========================================================

  const submit = async () => {
    if (!canSave || saving) return;

    setSaving(true);

    const payload: UserPayload = {
      church: form.church,
      username: form.username.toLowerCase().trim(),
      name: form.name.trim(),
      role: form.role,
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      baptized: form.baptized,
      baptism_date: form.baptized
        ? form.baptism_date || null
        : null,
      profile_picture: form.profile_picture,
      status: form.status,
      notes: form.notes,
    };

    if (isNew) {
      payload.password = password;
    } else {
      payload.id = form.id;
    }

    try {
      await onSave(payload);
    } finally {
      setSaving(false);
    }
  };

  // ==========================================================
  // FORM UI
  // ==========================================================

  return (
    <Modal
      title={isNew ? "Sajili Mtumiaji" : "Hariri Mtumiaji"}
      onClose={onClose}
      wide
    >

      <div className="space-y-4">

        {/* PROFILE PICTURE */}

        <div className="flex items-center gap-4">

          <Avatar user={form} size={72} />

          <div>

            <button
              type="button"
              className="btn inline-flex items-center gap-1"
              onClick={() => fileRef.current?.click()}
            >
              <FiUpload size={14} />
              Pakia Picha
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

            <p className="text-[11px] text-slate-400 mt-1">
              Picha isizidi 2MB.
            </p>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={onPicture}
            />

          </div>
        </div>

        {/* MAIN FIELDS */}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

          <Field label="Jina Kamili *">
            <input
              className="input"
              value={form.name}
              onChange={(event) => set("name", event.target.value)}
              placeholder="Ingiza jina kamili"
            />
          </Field>

          <Field label="Username *">
            <input
              className="input"
              value={form.username}
              onChange={(event) =>
                set("username", event.target.value.toLowerCase())
              }
              placeholder="username"
            />
          </Field>

          {isNew && (
            <Field label="Neno la Siri *">
              <input
                type="password"
                className="input"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Angalau herufi/namba 4"
              />
            </Field>
          )}

          <Field label="Ruhusa (Role)">
            <select
              className="input"
              value={form.role}
              onChange={(event) =>
                set("role", event.target.value as UserRole)
              }
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABEL[role]}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Kanisa">
            <select
              className="input"
              value={form.church ?? ""}
              onChange={(event) =>
                set("church", event.target.value || null)
              }
            >
              <option value="">
                — Mtaa —
              </option>

              {churches.map((church) => (
                <option key={church.id} value={church.id}>
                  {church.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Email">
            <input
              type="email"
              className="input"
              value={form.email}
              onChange={(event) => set("email", event.target.value)}
              placeholder="example@email.com"
            />
          </Field>

          <Field label="Simu">
            <input
              className="input"
              value={form.phone}
              onChange={(event) => set("phone", event.target.value)}
              placeholder="07XXXXXXXX"
            />
          </Field>

          <Field label="Anwani">
            <input
              className="input"
              value={form.address}
              onChange={(event) => set("address", event.target.value)}
              placeholder="Anwani ya mtumiaji"
            />
          </Field>

          <Field label="Hali">
            <select
              className="input"
              value={form.status}
              onChange={(event) =>
                set("status", event.target.value as UserStatus)
              }
            >
              <option value="ACTIVE">Hai</option>
              <option value="INACTIVE">Isiyo hai</option>
              <option value="PENDING">Inasubiri</option>
            </select>
          </Field>

          <Field label="Amebatizwa?">
            <select
              className="input"
              value={form.baptized ? "yes" : "no"}
              onChange={(event) =>
                set("baptized", event.target.value === "yes")
              }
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
                onChange={(event) =>
                  set("baptism_date", event.target.value || null)
                }
              />
            </Field>
          )}

        </div>

        {/* NOTES */}

        <Field label="Maelezo ya ziada">
          <textarea
            className="input min-h-[70px]"
            value={form.notes}
            onChange={(event) => set("notes", event.target.value)}
            placeholder="Maelezo mengine kuhusu mtumiaji..."
          />
        </Field>

        {/* BUTTONS */}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">

          <button
            type="button"
            className="btn inline-flex items-center gap-1"
            onClick={onClose}
            disabled={saving}
          >
            <FiX size={14} />
            Ghairi
          </button>

          <button
            type="button"
            className="btn-primary inline-flex items-center gap-1 disabled:opacity-50"
            onClick={submit}
            disabled={!canSave || saving}
          >
            {saving ? (
              <FiLoader size={14} className="animate-spin" />
            ) : (
              <FiSave size={14} />
            )}

            {saving
              ? "Inahifadhi..."
              : isNew
                ? "Sajili"
                : "Hifadhi"
            }
          </button>

        </div>

      </div>

    </Modal>
  );
}

// ============================================================
// RESET PASSWORD MODAL
// ============================================================

function ResetPasswordModal({
  user,
  onClose,
  onSave,
}: {
  user: User;
  onClose: () => void;
  onSave: (password: string) => void;
}) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [saving, setSaving] = useState(false);

  const canSave =
    password.length >= 4 &&
    password === confirm;

  const submit = async () => {
    if (!canSave || saving) return;

    setSaving(true);

    try {
      await onSave(password);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Weka Neno la Siri Jipya — ${user.name}`}
      onClose={onClose}
    >

      <div className="space-y-3">

        <Field label="Neno Jipya la Siri">
          <input
            type="password"
            className="input"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Ingiza neno jipya la siri"
          />
        </Field>

        <Field label="Rudia Neno la Siri">
          <input
            type="password"
            className="input"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            placeholder="Rudia neno jipya la siri"
          />
        </Field>

        {password && password.length < 4 && (
          <p className="text-xs text-red-600">
            Neno la siri liwe na angalau herufi/namba 4.
          </p>
        )}

        {password && confirm && password !== confirm && (
          <p className="text-xs text-red-600">
            Maneno ya siri hayafanani.
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">

          <button
            type="button"
            className="btn"
            onClick={onClose}
            disabled={saving}
          >
            Ghairi
          </button>

          <button
            type="button"
            className="btn-primary disabled:opacity-50 inline-flex items-center gap-1"
            disabled={!canSave || saving}
            onClick={submit}
          >
            {saving && (
              <FiLoader size={14} className="animate-spin" />
            )}

            {saving ? "Inabadilisha..." : "Badilisha"}
          </button>

        </div>

      </div>

    </Modal>
  );
}

// ============================================================
// CONFIRM DELETE MODAL
// ============================================================

function ConfirmModal({
  title,
  message,
  onCancel,
  onConfirm,
}: {
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
    >

      <p className="text-sm text-slate-600 mb-4">
        {message}
      </p>

      <div className="flex justify-end gap-2">

        <button
          type="button"
          className="btn"
          onClick={onCancel}
        >
          Ghairi
        </button>

        <button
          type="button"
          className="btn-danger inline-flex items-center gap-1"
          onClick={onConfirm}
        >
          <FiTrash2 size={14} />
          Futa
        </button>

      </div>

    </Modal>
  );
}

// ============================================================
// BASE MODAL
// ============================================================

function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">

      <div
        className={`bg-white rounded-xl shadow-xl border border-slate-200 w-full ${
          wide ? "max-w-3xl" : "max-w-lg"
        } max-h-[90vh] overflow-y-auto`}
      >

        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 sticky top-0 bg-white z-10">

          <h3 className="font-semibold text-slate-800">
            {title}
          </h3>

          <button
            type="button"
            onClick={onClose}
            aria-label="Funga"
            className="p-1 rounded hover:bg-slate-100 text-slate-500"
          >
            <FiX size={18} />
          </button>

        </div>

        <div className="p-4">
          {children}
        </div>

      </div>

    </div>
  );
}

// ============================================================
// FORM FIELD
// ============================================================

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">

      <span className="text-xs font-medium text-slate-600">
        {label}
      </span>

      <div className="mt-1">
        {children}
      </div>

    </label>
  );
}
