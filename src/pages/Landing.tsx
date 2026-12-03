import { Link } from "react-router-dom";
import {
  FiArrowRight,
  FiLogIn,
  FiTrendingUp,
  FiShield,
  FiUsers,
  FiBarChart2,
  FiFileText,
  FiCheckCircle,
  FiHome,
  FiLayers,
  FiClipboard,
  FiTarget,
  FiZap,
  FiClock,
  FiDollarSign,
} from "react-icons/fi";

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-slate-800">
      {/* ================= NAVBAR ================= */}
      <nav className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center font-bold">
              H
            </div>
            <div>
              <div className="font-bold text-slate-800 text-sm leading-tight">
                Hazina
              </div>
              <div className="text-[10px] text-slate-500 leading-tight">
                Mtaa wa Kwembe
              </div>
            </div>
          </Link>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-brand-600 transition-colors">
              Vipengele
            </a>
            <a href="#how" className="hover:text-brand-600 transition-colors">
              Jinsi Inavyofanya Kazi
            </a>
            <a href="#roles" className="hover:text-brand-600 transition-colors">
              Watumiaji
            </a>
          </div>
          <Link
            to="/login"
            className="btn-primary inline-flex items-center gap-2"
          >
            <FiLogIn size={16} />
            Ingia
          </Link>
        </div>
      </nav>

      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-white to-brand-100">
        <div className="max-w-4xl mx-auto px-4 py-20 md:py-28 text-center">
          <div className="inline-flex items-center gap-2 bg-brand-100 text-brand-700 text-xs font-semibold px-3 py-1 rounded-full mb-4">
            <FiZap size={14} />
            Mfumo wa Kisasa wa Hazina
          </div>
          <h1 className="text-4xl md:text-5xl font-bold leading-tight text-slate-900">
            Simamia{" "}
            <span className="text-brand-600">Hazina ya Makanisa</span>{" "}
            kwa Urahisi na Usahihi
          </h1>
          <p className="mt-4 text-base md:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
            Mfumo mmoja unaosimamia makanisa mengi ndani ya Mtaa.
            Ingiza matoleo, hesabu amana za SEC, chapisha ripoti, na
            simamia bajeti kwa dakika chache — bila kazi ngumu.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/login" className="btn-primary inline-flex items-center gap-2">
              <FiLogIn size={16} />
              Anza Sasa
            </Link>
            <a href="#features" className="btn inline-flex items-center gap-2">
              <FiArrowRight size={16} />
              Ona Vipengele
            </a>
          </div>
          <div className="mt-6 flex flex-wrap justify-center items-center gap-4 text-xs text-slate-500">
            <div className="flex items-center gap-1">
              <FiCheckCircle size={14} className="text-emerald-600" />
              Bila malipo ya awali
            </div>
            <div className="flex items-center gap-1">
              <FiCheckCircle size={14} className="text-emerald-600" />
              Data yako iko salama
            </div>
            <div className="flex items-center gap-1">
              <FiCheckCircle size={14} className="text-emerald-600" />
              Rahisi kutumia
            </div>
          </div>
        </div>
      </section>

      {/* ================= FEATURES ================= */}
      <section id="features" className="py-16 md:py-24 bg-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <div className="text-brand-600 font-semibold text-sm uppercase tracking-wide">
              Vipengele
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mt-2 text-slate-900">
              Kila Kitu Unachohitaji
            </h2>
            <p className="text-slate-600 mt-3 max-w-xl mx-auto">
              Kutoka maingizo ya Sabato hadi ripoti za SEC — kila kitu kiko
              mahali pamoja.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            <Feature
              icon={<FiBarChart2 size={22} />}
              title="Amana za SEC"
              desc="Zaka, Sadaka 50%, Makambi, na Sadaka Maalum — hesabu ya kiotomatiki kila Sabato."
            />
            <Feature
              icon={<FiLayers size={22} />}
              title="Makanisa Mengi"
              desc="Simamia makanisa yote ndani ya Mtaa kwa dashboard moja."
            />
            <Feature
              icon={<FiFileText size={22} />}
              title="Ripoti za Kiotomatiki"
              desc="Financial Statement, SEC Monthly, na ripoti za idara — tayari kuchapishwa."
            />
            <Feature
              icon={<FiTarget size={22} />}
              title="Bajeti kwa Mwaka"
              desc="Panga bajeti ya mwaka, fuatilia matumizi kwa mwezi, na pata tahadhari."
            />
            <Feature
              icon={<FiClipboard size={22} />}
              title="Maombi ya Matumizi"
              desc="Idhinisha maombi kwa hatua — kutoka kiongozi hadi baraza — kwa usalama."
            />
            <Feature
              icon={<FiShield size={22} />}
              title="Usalama na Uwazi"
              desc="Historia kamili ya kila mabadiliko, na backup ya data kila wiki."
            />
          </div>
        </div>
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section id="how" className="py-16 md:py-24 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <div className="text-brand-600 font-semibold text-sm uppercase tracking-wide">
              Jinsi Inavyofanya Kazi
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mt-2 text-slate-900">
              Hatua Nne Tu
            </h2>
          </div>
          <div className="grid md:grid-cols-4 gap-6">
            <Step
              n="1"
              icon={<FiHome size={22} />}
              title="Sajili Makanisa"
              desc="Ongeza makanisa yote ya Mtaa wako."
            />
            <Step
              n="2"
              icon={<FiUsers size={22} />}
              title="Ongeza Wahazini"
              desc="Kila kanisa linaweka mweka hazina wake."
            />
            <Step
              n="3"
              icon={<FiBarChart2 size={22} />}
              title="Ingiza Matoleo"
              desc="Jumamosi, ingiza zaka, sadaka, na mapato ya idara."
            />
            <Step
              n="4"
              icon={<FiFileText size={22} />}
              title="Tuma Ripoti"
              desc="Mfumo unatengeneza na kutuma ripoti kwa SEC."
            />
          </div>
        </div>
      </section>

      {/* ================= ROLES ================= */}
      <section id="roles" className="py-16 md:py-24 bg-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <div className="text-brand-600 font-semibold text-sm uppercase tracking-wide">
              Watumiaji
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mt-2 text-slate-900">
              Kila Mtu na Eneo Lake
            </h2>
            <p className="text-slate-600 mt-3 max-w-xl mx-auto">
              Mfumo unajua kila mtu anachoweza kufanya. Hakuna kuchanganya.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            <RoleCard
              icon={<FiHome size={20} />}
              title="Mchungaji Mkuu"
              points={[
                "Anaona makanisa yote",
                "Anabadilisha kanisa lolote",
                "Anasajili makanisa mapya",
                "Anaona ripoti zote",
              ]}
            />
            <RoleCard
              icon={<FiDollarSign size={20} />}
              title="Mweka Hazina"
              points={[
                "Anaingiza matoleo ya Sabato",
                "Anaandaa bajeti",
                "Anakagua maombi",
                "Anachapisha statement",
              ]}
            />
            <RoleCard
              icon={<FiUsers size={20} />}
              title="Mchungaji wa Kanisa"
              points={[
                "Anaidhinisha maingizo",
                "Anaidhinisha matumizi",
                "Anasaini statement",
                "Anaona ripoti za kanisa",
              ]}
            />
          </div>
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section className="py-16 bg-gradient-to-r from-brand-600 to-brand-500 text-white">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 bg-white/20 text-white text-xs font-semibold px-3 py-1 rounded-full mb-4">
            <FiClock size={14} />
            Anza leo — dakika moja tu
          </div>
          <h2 className="text-3xl md:text-4xl font-bold">
            Tayari Kusimamia Hazina?
          </h2>
          <p className="mt-3 text-white/90 max-w-xl mx-auto">
            Ingia kwenye mfumo na uanze kusimamia makanisa yako kwa
            urahisi. Hakuna kadi ya benki, hakuna kujisajili kwa muda mrefu.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-flex items-center gap-2 bg-white text-brand-700 font-semibold px-6 py-3 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <FiLogIn size={18} />
            Ingia Sasa
          </Link>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="bg-white border-t border-slate-200 py-10">
        <div className="max-w-6xl mx-auto px-4 grid md:grid-cols-3 gap-6 text-sm">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center font-bold text-sm">
                H
              </div>
              <div>
                <div className="font-bold text-slate-800">Hazina</div>
                <div className="text-[10px] text-slate-500">Mtaa wa Kwembe</div>
              </div>
            </div>
            <p className="text-slate-500 text-xs leading-relaxed">
              Mfumo wa kisasa wa kusimamia hazina ya makanisa ndani ya Mtaa.
              Rahisi, salama, na wa haraka.
            </p>
          </div>
          <div>
            <div className="font-semibold text-slate-800 mb-2">Viungo</div>
            <div className="space-y-1 text-slate-600">
              <a href="#features" className="block hover:text-brand-600 transition-colors">
                Vipengele
              </a>
              <a href="#how" className="block hover:text-brand-600 transition-colors">
                Jinsi Inavyofanya Kazi
              </a>
              <a href="#roles" className="block hover:text-brand-600 transition-colors">
                Watumiaji
              </a>
              <Link to="/login" className="block hover:text-brand-600 transition-colors">
                Ingia
              </Link>
            </div>
          </div>
          <div>
            <div className="font-semibold text-slate-800 mb-2">Mawasiliano</div>
            <div className="text-slate-600 text-xs space-y-1">
              <div>Mtaa wa Kwembe</div>
              <div>Dar es Salaam, Tanzania</div>
              <div>info@hazina.tz</div>
              <div>+255 700 000 000</div>
            </div>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-4 mt-8 pt-6 border-t border-slate-100 text-xs text-slate-400 text-center">
          © {new Date().getFullYear()} Mtaa wa Kwembe — Haki zote zimehifadhiwa.
        </div>
      </footer>
    </div>
  );
}

/* ================= SUB-COMPONENTS ================= */

function Feature({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-md hover:border-brand-200 transition-all">
      <div className="w-10 h-10 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="font-semibold text-slate-800">{title}</h3>
      <p className="text-sm text-slate-600 mt-1 leading-relaxed">{desc}</p>
    </div>
  );
}

function Step({ n, icon, title, desc }: { n: string; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="relative bg-white border border-slate-200 rounded-xl p-5 hover:shadow-md transition-all">
      <div className="absolute -top-3 -left-3 w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center text-sm font-bold">
        {n}
      </div>
      <div className="w-10 h-10 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="font-semibold text-slate-800">{title}</h3>
      <p className="text-sm text-slate-600 mt-1 leading-relaxed">{desc}</p>
    </div>
  );
}

function RoleCard({ icon, title, points }: { icon: React.ReactNode; title: string; points: string[] }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-md transition-all">
      <div className="w-10 h-10 rounded-lg bg-brand-600 text-white flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="font-semibold text-slate-800">{title}</h3>
      <ul className="mt-3 space-y-1.5">
        {points.map((p) => (
          <li key={p} className="flex items-start gap-2 text-sm text-slate-600">
            <FiCheckCircle size={14} className="text-emerald-600 mt-0.5 shrink-0" />
            <span>{p}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}