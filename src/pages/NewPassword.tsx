import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiLock, FiArrowLeft, FiEye, FiEyeOff, FiCheckCircle,
  FiAlertCircle, FiKey, FiLoader, FiInfo,
} from "react-icons/fi";
import { authApi } from "../lib/aut";

export default function NewPassword() {
  const nav = useNavigate();
  const [pwd, setPwd] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetToken, setResetToken] = useState("");

  // ============================================================
  // INIT — chukua reset_token kutoka sessionStorage
  // ============================================================
  useEffect(() => {
    const token = sessionStorage.getItem("reset_token") || "";
    setResetToken(token);
    if (!token) {
      nav("/forgot-password", { replace: true });
    }
  }, [nav]);

  // ============================================================
  // SUBMIT
  // ============================================================
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setOk("");

    if (!pwd || pwd.length < 4) {
      return setErr("Neno la siri liwe angalau herufi 4.");
    }
    if (pwd !== confirm) {
      return setErr("Maneno ya siri hayafanani.");
    }
    if (!resetToken) {
      return setErr("Reset token haipo. Anza upya kutoka /forgot-password.");
    }

    setLoading(true);
    try {
      await authApi.resetConfirm(resetToken, pwd);
      sessionStorage.removeItem("reset_token");
      setOk("Neno la siri limebadilishwa!");
      setTimeout(() => nav("/login"), 1500);
    } catch (e: any) {
      const msg =
        e?.response?.data?.detail ||
        "Imeshindwa kubadilisha neno la siri.";
      setErr(msg);
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // SUCCESS SCREEN
  // ============================================================
  if (ok) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-6 rounded-2xl shadow border border-slate-200 max-w-md text-center">
          <FiCheckCircle className="text-emerald-600 mx-auto mb-2" size={48} />
          <h2 className="font-bold text-lg">{ok}</h2>
          <p className="text-sm text-slate-500 mt-1">
            Tunakupeleka kwenye ukurasa wa kuingia...
          </p>
        </div>
      </div>
    );
  }

  // ============================================================
  // MAIN UI
  // ============================================================
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-brand-100 p-4">
      <div className="w-full max-w-md">
        <button
          onClick={() => nav("/forgot-password")}
          className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-700 mb-6 transition-colors"
        >
          <FiArrowLeft size={14} /> Rudi Nyuma
        </button>

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 text-white mb-3 shadow-lg shadow-brand-200">
            <FiKey size={26} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">
            Weka Neno Jipya la Siri
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Weka neno la siri jipya kwa akaunti yako.
          </p>
        </div>

        <form
          onSubmit={submit}
          className="bg-white p-6 rounded-2xl shadow-xl border border-slate-100 space-y-4"
        >
          {err && (
            <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
              <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          <label className="block">
            <span className="text-xs font-medium text-slate-600">
              Neno Jipya la Siri
            </span>
            <div className="mt-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
              <FiLock className="text-slate-400" size={16} />
              <input
                className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
                type={showPwd ? "text" : "password"}
                value={pwd}
                onChange={(e) => setPwd(e.target.value)}
                placeholder="••••••••"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="text-slate-400 hover:text-brand-600 p-1"
                title={showPwd ? "Ficha" : "Onyesha"}
              >
                {showPwd ? <FiEyeOff size={16} /> : <FiEye size={16} />}
              </button>
            </div>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">
              Rudia Neno Jipya
            </span>
            <div className="mt-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
              <FiLock className="text-slate-400" size={16} />
              <input
                className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
                type={showPwd ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••••"
              />
            </div>
          </label>

          {/* Live validation */}
          {pwd && confirm && pwd !== confirm && (
            <p className="text-xs text-red-600 flex items-center gap-1">
              <FiAlertCircle size={12} /> Maneno ya siri hayafanani.
            </p>
          )}

          {pwd && confirm && pwd === confirm && pwd.length >= 4 && (
            <p className="text-xs text-emerald-600 flex items-center gap-1">
              <FiCheckCircle size={12} /> Maneno ya siri yanafanana.
            </p>
          )}

          <button
            className="btn-primary w-full inline-flex items-center justify-center gap-2 disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            {loading ? (
              <>
                <FiLoader className="animate-spin" size={16} />{" "}
                Inahifadhi...
              </>
            ) : (
              <>
                <FiCheckCircle size={16} /> Badilisha Neno la Siri
              </>
            )}
          </button>

          <div className="flex items-start gap-2 bg-brand-50 border border-brand-200 rounded-lg p-3 text-xs text-brand-800">
            <FiInfo className="shrink-0 mt-0.5" size={14} />
            <span>
              Baada ya kubadilisha, unaweza kuingia kwa neno jipya la siri
              kwenye ukurasa wa Ingia.
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}