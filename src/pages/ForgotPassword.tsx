import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiPhone, FiArrowLeft, FiSend, FiAlertCircle, FiKey,
  FiCheckCircle, FiLoader, FiInfo,
} from "react-icons/fi";
import { authApi } from "../lib/aut";

export default function ForgotPassword() {
  const nav = useNavigate();
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(false);

  const validatePhone = (p: string) => /^\+?[0-9\s-]{9,15}$/.test(p.trim());

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setOk("");

    const trimmed = phone.trim();
    if (!trimmed) return setErr("Weka namba ya simu.");
    if (!validatePhone(trimmed)) {
      return setErr("Namba si sahihi. Tumia +255XXXXXXXXX au 07XXXXXXXX.");
    }

    setLoading(true);
    try {
      const res = await authApi.resetRequestOtp(trimmed);
      setOk(res.detail);

      // Hifadhi phone + purpose kwa hatua inayofuata
      sessionStorage.setItem("reset_phone", trimmed);
      sessionStorage.setItem("otp_purpose", "RESET_PASSWORD");

      setTimeout(() => nav("/verify-phone"), 1200);
    } catch (error: any) {
      const msg =
        error?.response?.data?.detail ||
        "Imeshindwa kutuma OTP. Jaribu tena baadaye.";
      setErr(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-brand-100 p-4">
      <div className="w-full max-w-md">
        <Link
          to="/login"
          className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-700 mb-6 transition-colors"
        >
          <FiArrowLeft size={14} /> Rudi kwenye Ingia
        </Link>

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 text-white mb-3 shadow-lg shadow-brand-200">
            <FiKey size={26} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">
            Umesahau Neno la Siri?
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Weka namba yako ya simu. Tutakutumia OTP kubadilisha neno la siri.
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

          {ok && (
            <div className="flex items-start gap-2 bg-emerald-50 text-emerald-700 text-sm px-3 py-2 rounded-lg border border-emerald-200">
              <FiCheckCircle size={16} className="mt-0.5 shrink-0" />
              <span>{ok}</span>
            </div>
          )}

          <label className="block">
            <span className="text-xs font-medium text-slate-600">
              Namba ya Simu
            </span>
            <div className="mt-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
              <FiPhone className="text-slate-400" size={16} />
              <input
                className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+255 712 345 678"
                autoFocus
                autoComplete="tel"
              />
            </div>
          </label>

          <button
            className="btn-primary w-full inline-flex items-center justify-center gap-2 disabled:opacity-60"
            type="submit"
            disabled={loading || !!ok}
          >
            {loading ? (
              <>
                <FiLoader className="animate-spin" size={16} /> Inatuma...
              </>
            ) : (
              <>
                <FiSend size={16} /> Tuma OTP
              </>
            )}
          </button>

          <div className="flex items-start gap-2 bg-brand-50 border border-brand-200 rounded-lg p-3 text-xs text-brand-800">
            <FiInfo className="shrink-0 mt-0.5" size={14} />
            <span>
              Tutakutumia namba ya siri (OTP) kwenye simu yako. Hakikisha
              namba uliyoweka ni ile iliyosajiliwa kwenye mfumo.
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}