import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  FiArrowLeft, FiLogIn, FiEye, FiEyeOff, FiUser, FiLock,
  FiAlertCircle, FiUserPlus, FiKey,
} from "react-icons/fi";
import { useAuth } from "../lib/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const nav = useNavigate();
  const loc = useLocation();
  const from = (loc.state as any)?.from || "/dashboard";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      await login(u.trim(), p);
      nav(from, { replace: true });
    } catch (error: any) {
      const msg =
        error?.response?.data?.detail ||
        "Jina la mtumiaji au neno la siri si sahihi.";
      setErr(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-brand-100 p-4">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-700 mb-6 transition-colors"
        >
          <FiArrowLeft size={14} /> Rudi kwenye Landing
        </Link>

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 text-white font-bold text-2xl shadow-lg shadow-brand-200 mb-3">
            H
          </div>
          <h1 className="text-2xl font-bold text-slate-800">Karibu Tena</h1>
          <p className="text-sm text-slate-500">
            Mfumo wa Hazina · Mtaa wa Kwembe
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
              Username
            </span>
            <div className="mt-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
              <FiUser className="text-slate-400" size={16} />
              <input
                className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
                value={u}
                onChange={(e) => setU(e.target.value)}
                placeholder="Ingiza username yako"
                autoComplete="username"
              />
            </div>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">
              Password
            </span>
            <div className="mt-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
              <FiLock className="text-slate-400" size={16} />
              <input
                className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
                type={showPwd ? "text" : "password"}
                value={p}
                onChange={(e) => setP(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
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

          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-xs text-brand-700 hover:text-brand-800 hover:underline inline-flex items-center gap-1"
            >
              <FiKey size={12} /> Umesahau neno la siri?
            </Link>
          </div>

          <button
            className="btn-primary w-full inline-flex items-center justify-center gap-2 disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            <FiLogIn size={16} /> {loading ? "Inaingia..." : "Ingia"}
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-2 bg-white text-slate-400">au</span>
            </div>
          </div>

          <Link
            to="/register"
            className="btn w-full inline-flex items-center justify-center gap-2"
          >
            <FiUserPlus size={16} /> Sajili Akaunti Mpya
          </Link>

          <div className="text-[11px] text-slate-400 text-center border-t pt-3">
            <p>
              Huna akaunti?{" "}
              <Link
                to="/register"
                className="font-semibold text-brand-700 hover:underline"
              >
                Sajili hapa
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}