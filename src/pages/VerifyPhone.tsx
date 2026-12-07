import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft, FiCheckCircle, FiAlertCircle, FiRefreshCw, FiShield,
} from "react-icons/fi";
import { authApi } from "../lib/aut";

export default function VerifyPhone() {
  const nav = useNavigate();
  const [code, setCode] = useState<string[]>(["", "", "", "", "", ""]);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState(false);
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(60);
  const [attempts, setAttempts] = useState(0);
  const [phone, setPhone] = useState("");
  const [purpose, setPurpose] = useState("REGISTER");
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    const p = sessionStorage.getItem("otp_phone") || "";
    const pp = sessionStorage.getItem("otp_purpose") || "REGISTER";
    setPhone(p);
    setPurpose(pp);
    if (!p) {
      nav("/register");
      return;
    }
    setTimeout(() => inputsRef.current[0]?.focus(), 100);
  }, [nav]);

  useEffect(() => {
    if (seconds <= 0) return;
    const id = setInterval(() => setSeconds((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [seconds]);

  const submit = async () => {
    setErr("");
    const entered = code.join("");
    if (entered.length !== 6) return setErr("Weka tarakimu 6.");

    setLoading(true);
    try {
      if (purpose === "REGISTER") {
        await authApi.registerVerifyOtp(phone, entered);
      } else {
        // reset flow — redirect to new-password
        sessionStorage.setItem("otp_code", entered);
        nav("/new-password");
        return;
      }
      sessionStorage.removeItem("otp_phone");
      sessionStorage.removeItem("otp_purpose");
      setOk(true);
      setTimeout(() => nav("/dashboard"), 1500);
    } catch (e: any) {
      const msg = e?.response?.data?.detail || "OTP si sahihi.";
      setErr(msg);
      setAttempts((a) => a + 1);
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      if (purpose === "REGISTER") {
        // register inahitaji data upya — nav kwa /register
        nav("/register");
      } else {
        await authApi.resetRequestOtp(phone);
      }
      setSeconds(60);
      setAttempts(0);
      setErr("");
    } catch (e: any) {
      setErr(e?.response?.data?.detail || "Imeshindwa kutuma OTP.");
    }
  };

  const onChangeDigit = (i: number, v: string) => {
    const digits = v.replace(/\D/g, "");
    if (!digits) {
      const next = [...code]; next[i] = ""; setCode(next); return;
    }
    const next = [...code];
    for (let k = 0; k < digits.length && i + k < 6; k++) next[i + k] = digits[k];
    setCode(next);
    const nextFocus = Math.min(i + digits.length, 5);
    inputsRef.current[nextFocus]?.focus();
  };

  const onKeyDown = (i: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !code[i] && i > 0) inputsRef.current[i - 1]?.focus();
  };

  if (ok) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-6 rounded-2xl shadow border border-slate-200 max-w-md text-center">
          <FiCheckCircle className="text-emerald-600 mx-auto mb-2" size={48} />
          <h2 className="font-bold text-lg">Akaunti imethibitishwa!</h2>
          <p className="text-sm text-slate-500 mt-1">Tunakupeleka kwenye dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-brand-100 p-4">
      <div className="w-full max-w-md">
        <button onClick={() => nav("/register")} className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-700 mb-6">
          <FiArrowLeft size={14} /> Rudi Usajili
        </button>

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 text-white mb-3">
            <FiShield size={26} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">Thibitisha Simu</h1>
          <p className="text-sm text-slate-500 mt-1">
            Tumetuma OTP kwenye <b>{phone}</b>
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-xl border border-slate-100 space-y-4">
          {err && (
            <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
              <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          <div className="flex justify-center gap-2">
            {code.map((c, i) => (
              <input
                key={i}
                ref={(el) => { inputsRef.current[i] = el; }}
                inputMode="numeric"
                maxLength={6}
                value={c}
                onChange={(e) => onChangeDigit(i, e.target.value)}
                onKeyDown={(e) => onKeyDown(i, e)}
                className="w-11 h-12 text-center text-xl font-bold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
            ))}
          </div>

          <div className="flex justify-between text-xs text-slate-500">
            <span>Majaribio: {attempts}/5</span>
            <span>Muda: {seconds}s</span>
          </div>

          <button
            className="btn-primary w-full inline-flex items-center justify-center gap-2 disabled:opacity-50"
            onClick={submit}
            disabled={loading}
          >
            <FiCheckCircle size={16} /> {loading ? "Inathibitisha..." : "Thibitisha"}
          </button>

          <button className="btn w-full inline-flex items-center justify-center gap-2" onClick={resend} disabled={seconds > 0}>
            <FiRefreshCw size={14} /> Tuma OTP Mpya {seconds > 0 && `(${seconds}s)`}
          </button>
        </div>
      </div>
    </div>
  );
}