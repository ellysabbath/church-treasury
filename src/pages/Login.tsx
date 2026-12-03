import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../lib/auth";

export default function Login() {
  const [u, setU] = useState("mtaa");
  const [p, setP] = useState("mtaa");
  const [err, setErr] = useState("");
  const nav = useNavigate();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!login(u, p)) return setErr("Jina la mtumiaji au neno la siri si sahihi.");
    nav("/");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-brand-100 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 text-white font-bold text-2xl shadow-lg shadow-brand-200 mb-3">
            H
          </div>
          <h1 className="text-2xl font-bold text-slate-800">Mfumo wa Hazina</h1>
          <p className="text-sm text-slate-500">Mtaa wa Kwembe · Multi-Church</p>
        </div>

        <form onSubmit={submit} className="bg-white p-6 rounded-2xl shadow-xl border border-slate-100 space-y-4">
          {err && (
            <div className="bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
              {err}
            </div>
          )}
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Username</span>
            <input className="input mt-1" value={u} onChange={(e) => setU(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Password</span>
            <input
              className="input mt-1"
              type="password"
              value={p}
              onChange={(e) => setP(e.target.value)}
            />
          </label>
          <button className="btn-primary w-full">Ingia</button>

          <div className="text-[11px] text-slate-400 text-center space-y-0.5 border-t pt-3">
            <div className="font-semibold text-slate-500">Demo Accounts</div>
            <div>mtaa / mtaa (Mchungaji Mkuu)</div>
            <div>kwembe.treasurer / treasurer</div>
            <div>mbezi.treasurer / treasurer</div>
          </div>
        </form>
      </div>
    </div>
  );
}