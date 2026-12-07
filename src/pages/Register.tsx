import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiArrowLeft, FiUser, FiMail, FiPhone, FiLock, FiMapPin,
  FiEye, FiEyeOff, FiUserPlus, FiAlertCircle, FiChevronDown,
  FiCheckCircle, FiInfo, FiLoader, FiCopy,
} from "react-icons/fi";
import { authApi, type Role } from "../lib/aut";
import { api } from "../lib/api";

const ROLES: { value: Role; label: string }[] = [
  { value: "MCHUNGAJI", label: "Mchungaji" },
  { value: "MZEE_KIONGOZI", label: "Mzee Kiongozi" },
  { value: "MHAZINI", label: "Mhazini" },
  { value: "MKUU_WA_UWAKILI", label: "Mkuu wa Uwakili" },
];

export default function Register() {
  const nav = useNavigate();
  const [showPwd, setShowPwd] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [churches, setChurches] = useState<{ id: string; name: string; code: string }[]>([]);
  const [fetchingChurches, setFetchingChurches] = useState(true);
  const [devOtp, setDevOtp] = useState("");
  const [copied, setCopied] = useState(false);

  const [f, setF] = useState({
    name: "",
    username: "",
    email: "",
    phone: "",
    address: "",
    password: "",
    confirm: "",
    role: "MHAZINI" as Role,
    churchId: "",
    baptized: false,
  });

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) =>
    setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/churches/");
        setChurches(data);
      } catch {
        /* ignore */
      } finally {
        setFetchingChurches(false);
      }
    })();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setDevOtp("");

    if (!f.name.trim()) return setErr("Jina kamili linahitajika.");
    if (!f.username.trim()) return setErr("Username linahitajika.");
    if (f.username.length < 3) return setErr("Username liwe angalau herufi 3.");
    if (!f.phone.trim()) return setErr("Namba ya simu inahitajika.");
    if (!/^\+?[0-9\s-]{9,15}$/.test(f.phone)) return setErr("Namba ya simu si sahihi.");
    if (!f.password || f.password.length < 4) return setErr("Neno la siri liwe angalau herufi 4.");
    if (f.password !== f.confirm) return setErr("Maneno ya siri hayafanani.");

    setLoading(true);
    try {
      const res = await authApi.registerRequestOtp({
        name: f.name,
        username: f.username.toLowerCase(),
        phone: f.phone,
        email: f.email,
        address: f.address,
        password: f.password,
        role: f.role,
        church: f.churchId || undefined,
        baptized: f.baptized,
      });

      // Hifadhi phone kwa verify
      sessionStorage.setItem("otp_phone", f.phone);
      sessionStorage.setItem("otp_purpose", "REGISTER");

      // Kama DEV mode — onyesha OTP kwanza
      if (res.otp) {
        setDevOtp(res.otp);
        sessionStorage.setItem("dev_otp", res.otp);
      } else {
        // Production — nenda moja kwa moja
        nav("/verify-phone");
      }
    } catch (error: any) {
      const msg =
        error?.response?.data?.detail ||
        "Imeshindwa kutuma OTP. Jaribu tena.";
      setErr(msg);
    } finally {
      setLoading(false);
    }
  };

  const copyOtp = () => {
    navigator.clipboard.writeText(devOtp);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const goToVerify = () => {
    nav("/verify-phone");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-brand-100 p-4">
      <div className="w-full max-w-2xl">
        <Link to="/login" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-700 mb-6">
          <FiArrowLeft size={14} /> Rudi kwenye Ingia
        </Link>

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 text-white font-bold text-2xl shadow-lg shadow-brand-200 mb-3">H</div>
          <h1 className="text-2xl font-bold text-slate-800">Sajili Akaunti Mpya</h1>
          <p className="text-sm text-slate-500">Jaza taarifa zako kuanza</p>
        </div>

        {devOtp && (
          <div className="mb-4 bg-amber-50 border-2 border-amber-300 rounded-2xl p-5 shadow-md">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                <FiInfo size={20} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-amber-900">DEVELOPMENT MODE — OTP Yako</h3>
                  <span className="text-[10px] bg-amber-200 text-amber-800 px-2 py-0.5 rounded-full font-semibold">
                    DEV ONLY
                  </span>
                </div>
                <p className="text-xs text-amber-800 mb-3">
                  OTP pia imetumwa kwenye SMS halisi kwa <b>{f.phone}</b>.
                  Hii ni ya kurahisisha testing tu.
                </p>

                <div className="flex items-center gap-2 bg-white rounded-xl border-2 border-amber-300 px-4 py-3">
                  <span className="text-3xl font-bold tracking-[0.3em] text-amber-900 font-mono">
                    {devOtp}
                  </span>
                  <button
                    onClick={copyOtp}
                    className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200 transition-colors text-xs font-medium"
                  >
                    {copied ? (
                      <><FiCheckCircle size={14} /> Imenakiliwa!</>
                    ) : (
                      <><FiCopy size={14} /> Nakili</>
                    )}
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={goToVerify} className="btn-primary inline-flex items-center gap-1.5">
                    <FiCheckCircle size={14} /> Endelea Kuthibitisha
                  </button>
                  <button onClick={() => { setDevOtp(""); setErr(""); }} className="btn">
                    Tuma Tena
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {!devOtp && (
          <form onSubmit={submit} className="bg-white p-6 rounded-2xl shadow-xl border border-slate-100 space-y-4">
            {err && (
              <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
                <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{err}</span>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-3">
              <Field label="Jina Kamili *">
                <div className="inputWrap">
                  <FiUser className="text-slate-400" />
                  <input className="in" value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="Juma Bakari" />
                </div>
              </Field>
              <Field label="Username *">
                <div className="inputWrap">
                  <FiUser className="text-slate-400" />
                  <input className="in" value={f.username} onChange={(e) => set("username", e.target.value.toLowerCase())} placeholder="juma.bakari" />
                </div>
              </Field>
              <Field label="Email">
                <div className="inputWrap">
                  <FiMail className="text-slate-400" />
                  <input className="in" type="email" value={f.email} onChange={(e) => set("email", e.target.value)} placeholder="juma@email.com" />
                </div>
              </Field>
              <Field label="Namba ya Simu *">
                <div className="inputWrap">
                  <FiPhone className="text-slate-400" />
                  <input className="in" value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+255 712 345 678" />
                </div>
              </Field>
              <Field label="Anwani">
                <div className="inputWrap">
                  <FiMapPin className="text-slate-400" />
                  <input className="in" value={f.address} onChange={(e) => set("address", e.target.value)} placeholder="Mtaa wa Kwembe" />
                </div>
              </Field>
              <Field label="Kanisa">
                <div className="inputWrap">
                  <select className="in" value={f.churchId} onChange={(e) => set("churchId", e.target.value)} disabled={fetchingChurches}>
                    <option value="">— Chagua Kanisa —</option>
                    {churches.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
                    ))}
                  </select>
                </div>
              </Field>
              <Field label="Wadhifa (Role) *">
                <div className="inputWrap">
                  <FiChevronDown className="text-slate-400" />
                  <select className="in" value={f.role} onChange={(e) => set("role", e.target.value as Role)}>
                    {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </div>
              </Field>
              <Field label="Neno la Siri *">
                <div className="inputWrap">
                  <FiLock className="text-slate-400" />
                  <input className="in" type={showPwd ? "text" : "password"} value={f.password} onChange={(e) => set("password", e.target.value)} />
                  <button type="button" onClick={() => setShowPwd((v) => !v)} className="text-slate-400 hover:text-brand-600 p-1">
                    {showPwd ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                  </button>
                </div>
              </Field>
              <Field label="Rudia Neno la Siri *">
                <div className="inputWrap">
                  <FiLock className="text-slate-400" />
                  <input className="in" type={showPwd ? "text" : "password"} value={f.confirm} onChange={(e) => set("confirm", e.target.value)} />
                </div>
              </Field>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={f.baptized} onChange={(e) => set("baptized", e.target.checked)} />
              Nimebatizwa
            </label>

            <button className="btn-primary w-full inline-flex items-center justify-center gap-2 disabled:opacity-60" type="submit" disabled={loading}>
              {loading ? <><FiLoader className="animate-spin" size={16} /> Inatuma OTP...</> : <><FiUserPlus size={16} /> Sajili & Tuma OTP</>}
            </button>
          </form>
        )}

        <div className="mt-4 text-center text-sm text-slate-500">
          Tayari una akaunti?{" "}
          <Link to="/login" className="text-brand-700 font-semibold hover:underline">Ingia</Link>
        </div>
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