import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiLogIn,
  FiEye,
  FiEyeOff,
  FiUser,
  FiLock,
  FiCheckCircle,
  FiAlertCircle,
} from "react-icons/fi";
import { login } from "../lib/auth";

export default function Login() {
  const [u, setU] = useState("mtaa");
  const [p, setP] = useState("mtaa");
  const [err, setErr] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [success, setSuccess] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    const user = login(u.trim(), p);
    if (!user) {
      setErr("Jina la mtumiaji au neno la siri si sahihi.");
      return;
    }
    setSuccess(true);
  };

  const fill = (username: string, password: string) => {
    setU(username);
    setP(password);
    setErr("");
  };

  if (success) {
    return <Navigate to="/dashboard" replace />;
  }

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
                placeholder="mfano: mtaa"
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

          <button
            className="btn-primary w-full inline-flex items-center justify-center gap-2"
            type="submit"
          >
            <FiLogIn size={16} /> Ingia
          </button>

          <div className="text-[11px] text-slate-400 text-center border-t pt-3">
            <p>
              Huna akaunti? Wasiliana na{" "}
              <span className="font-semibold text-slate-600">
                Mchungaji Mkuu
              </span>{" "}
              wa Mtaa.
            </p>
          </div>
        </form>

        <div className="mt-6 bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
            <FiCheckCircle size={14} className="text-emerald-600" />
            Demo Accounts — Bonyeza Kujaza
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            <DemoBtn label="Mchungaji Mkuu" user="mtaa" pwd="mtaa" onFill={fill} />
            <DemoBtn label="Mweka Hazina — Kwembe" user="kwembe.treasurer" pwd="treasurer" onFill={fill} />
            <DemoBtn label="Mchungaji — Kwembe" user="kwembe.pastor" pwd="pastor" onFill={fill} />
            <DemoBtn label="Msaidizi — Kwembe" user="kwembe.assistant" pwd="assistant" onFill={fill} />
            <DemoBtn label="Katibu — Kwembe" user="kwembe.secretary" pwd="secretary" onFill={fill} />
            <DemoBtn label="Mweka Hazina — Mbezi" user="mbezi.treasurer" pwd="treasurer" onFill={fill} />
            <DemoBtn label="Mchungaji — Mbezi" user="mbezi.pastor" pwd="pastor" onFill={fill} />
          </div>
        </div>
      </div>
    </div>
  );
}

function DemoBtn({
  label, user, pwd, onFill,
}: {
  label: string;
  user: string;
  pwd: string;
  onFill: (u: string, p: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onFill(user, pwd)}
      className="w-full flex items-center justify-between text-left px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-brand-300 hover:bg-brand-50 transition-colors"
    >
      <span className="text-xs text-slate-700">{label}</span>
      <span className="text-[10px] text-slate-400 font-mono">
        {user} / {pwd}
      </span>
    </button>
  );
}