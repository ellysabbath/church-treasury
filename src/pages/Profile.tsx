import { useState } from "react";
import { useAuth } from "../lib/AuthContext";
import { authApi } from "../lib/aut";
import Field from "../components/Field";
import {
  FiLock, FiSave, FiLoader, FiAlertCircle, FiCheckCircle,
} from "react-icons/fi";

export default function Profile() {
  const { user, refreshUser } = useAuth();

  const [currentPwd, setCurrentPwd] = useState("");
  const [pwd, setPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [success, setSuccess] = useState("");

  const changePassword = async () => {
    setErr("");
    setSuccess("");

    if (!currentPwd) return setErr("Weka neno la siri la sasa.");
    if (!pwd || pwd.length < 6) return setErr("Neno jipya liwe angalau herufi 6.");
    if (pwd !== confirmPwd) return setErr("Neno jipya na uthibitisho hazilingani.");

    setSaving(true);

    try {
      await authApi.changePassword(currentPwd, pwd);

      setCurrentPwd("");
      setPwd("");
      setConfirmPwd("");
      setSuccess("Neno la siri limebadilishwa.");

      try { await refreshUser(); } catch { /* ignore */ }
    } catch (e: any) {
      console.error("[Profile] change password error:", e);
      setErr(
        e?.response?.data?.detail ||
          e?.message ||
          "Imeshindwa kubadilisha neno la siri."
      );
    } finally {
      setSaving(false);
    }
  };

  const initials = (user?.name || user?.username || "?")
    .split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="page-title">My Profile</h1>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-brand-600 text-white flex items-center justify-center text-2xl font-bold">
          {initials}
        </div>
        <div>
          <div className="text-lg font-semibold">{user?.name || user?.username || "—"}</div>
          <div className="text-sm text-slate-500">@{user?.username || "—"}</div>
          <div className="text-xs uppercase text-slate-400 mt-1">
            {user?.role_display || user?.role || "—"}
            {user?.church_name && (
              <span className="ml-2 normal-case">· {user.church_name}</span>
            )}
          </div>
        </div>
      </div>

      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 bg-emerald-50 text-emerald-700 text-sm px-3 py-2 rounded-lg border border-emerald-200">
          <FiCheckCircle size={16} className="mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
        <h3 className="font-semibold flex items-center gap-2">
          <FiLock size={16} className="text-slate-600" />
          Badilisha Neno la Siri
        </h3>

        <Field label="Neno la Siri la Sasa">
          <input
            type="password"
            className="input"
            value={currentPwd}
            onChange={(e) => setCurrentPwd(e.target.value)}
            placeholder="Neno la siri la sasa"
          />
        </Field>

        <Field label="Neno Jipya la Siri">
          <input
            type="password"
            className="input"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
            placeholder="Angalau herufi 6"
          />
        </Field>

        <Field label="Thibitisha Neno Jipya">
          <input
            type="password"
            className="input"
            value={confirmPwd}
            onChange={(e) => setConfirmPwd(e.target.value)}
            placeholder="Rudia neno jipya"
          />
        </Field>

        <button
          type="button"
          className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
          onClick={() => void changePassword()}
          disabled={saving}
        >
          {saving ? (
            <><FiLoader className="animate-spin" size={16} /> Inahifadhi...</>
          ) : (
            <><FiSave size={16} /> Hifadhi</>
          )}
        </button>
      </div>
    </div>
  );
}