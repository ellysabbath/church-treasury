import { Link } from "react-router-dom";
import {
  FiArrowRight,
  FiLogIn,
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
  FiBookOpen,
  FiBriefcase,
  FiKey,
  FiHelpCircle,
  FiChevronDown,
  FiAward,
  FiHeart,
  FiChevronsRight,
} from "react-icons/fi";
import { useState } from "react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-slate-800 overflow-x-hidden">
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
            <a href="#faq" className="hover:text-brand-600 transition-colors">
              Maswali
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

      {/* ================= ROLES (with login link per role) ================= */}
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
              Chagua role yako na uingie moja kwa moja.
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
              loginHint="mtaa / mtaa"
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
              loginHint="kwembe.treasurer / treasurer"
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
              loginHint="kwembe.pastor / pastor"
            />
          </div>
        </div>
      </section>

      {/* ================= QUICK ACCESS ================= */}
      <section className="py-16 md:py-20 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <div className="text-brand-600 font-semibold text-sm uppercase tracking-wide">
              Ingia Moja kwa Moja
            </div>
            <h2 className="text-2xl md:text-3xl font-bold mt-2 text-slate-900">
              Chagua Role Yako
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <RoleButton
              to="/login"
              icon={<FiHome size={18} />}
              title="Mchungaji Mkuu"
              sub="Mtaa"
            />
            <RoleButton
              to="/login"
              icon={<FiDollarSign size={18} />}
              title="Mweka Hazina"
              sub="Kanisa"
            />
            <RoleButton
              to="/login"
              icon={<FiUsers size={18} />}
              title="Mchungaji"
              sub="Kanisa"
            />
            <RoleButton
              to="/login"
              icon={<FiBriefcase size={18} />}
              title="Katibu"
              sub="Kanisa"
            />
            <RoleButton
              to="/login"
              icon={<FiKey size={18} />}
              title="Kiongozi Idara"
              sub="Kanisa"
            />
            <RoleButton
              to="/login"
              icon={<FiBookOpen size={18} />}
              title="Baraza"
              sub="Kanisa"
            />
            <RoleButton
              to="/login"
              icon={<FiShield size={18} />}
              title="Mkaguzi"
              sub="Mtaa/Kanisa"
            />
            <RoleButton
              to="/login"
              icon={<FiClock size={18} />}
              title="Msaidizi"
              sub="Kanisa"
            />
          </div>
        </div>
      </section>

      {/* ================= TESTIMONIALS ================= */}
      <section className="py-16 md:py-24 bg-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <div className="text-brand-600 font-semibold text-sm uppercase tracking-wide">
              Maoni
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mt-2 text-slate-900">
              Watumiaji Wanasema Nini
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            <Testimonial
              quote="Awali nilikuwa natumia vitabu vya mkono. Sasa nahesabu amana za SEC kwa dakika moja tu. Mfumo umebadilisha kazi yangu kabisa."
              name="Ndugu Mwakyusa"
              role="Mweka Hazina, Kanisa la Kwembe"
            />
            <Testimonial
              quote="Kama Mchungaji, sasa naweza kuidhinisha maingizo na maombi ya matumizi kwa simu yangu. Hakuna kuchelewa tena."
              name="Mchungaji Juma"
              role="Mchungaji, Kanisa la Kwembe"
            />
            <Testimonial
              quote="Naona makanisa yote kwa dashboard moja. Najua kila kanisa linawasilisha au la. Uwazi umeboresha uongozi wa Mtaa."
              name="Mchungaji Mkuu"
              role="Msimamizi wa Mtaa"
            />
          </div>
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <section id="faq" className="py-16 md:py-24 bg-slate-50">
        <div className="max-w-3xl mx-auto px-4">
          <div className="text-center mb-10">
            <div className="text-brand-600 font-semibold text-sm uppercase tracking-wide">
              Maswali
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mt-2 text-slate-900">
              Maswali Yanayoulizwa Mara kwa Mara
            </h2>
          </div>
          <div className="space-y-3">
            <FAQ q="Je, mfumo unahitaji intaneti?" a="Hapana. Mfumo unahifadhi data kwenye browser yako (localStorage). Unafanya kazi bila intaneti." />
            <FAQ q="Je, naweza kusimamia makanisa mengi?" a="Ndiyo. Mchungaji Mkuu anaweza kuongeza makanisa yote ya Mtaa na kuyaona yote kwenye dashboard moja." />
            <FAQ q="Je, data yangu iko salama?" a="Ndiyo. Data inahifadhiwa kwenye kompyuta yako. Unaweza kupakua backup kila wiki kupitia ukurasa wa Backup." />
            <FAQ q="Je, ripoti za SEC zinatengenezwa kiotomatiki?" a="Ndiyo. Mfumo unatengeneza na kuwasilisha ripoti ya SEC tarehe 10 ya kila mwezi. Ukiona 'INACHELEWA' kwenye topbar, wasiliana na Mweka Hazina." />
            <FAQ q="Je, ninaweza kubadilisha role ya mtumiaji?" a="Ndiyo, kama wewe ni Mchungaji Mkuu au Mkaguzi. Nenda /users na ubadilishe role kwenye jedwali." />
            <FAQ q="Je, naweza kuchapisha ripoti?" a="Ndiyo. Kila ukurasa wa ripoti una kitufe cha 'Chapisha' kinachofungua print dialog. Unaweza kuchagua 'Save as PDF'." />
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
              <a href="#faq" className="block hover:text-brand-600 transition-colors">
                Maswali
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

function RoleCard({
  icon, title, points, loginHint,
}: {
  icon: React.ReactNode;
  title: string;
  points: string[];
  loginHint?: string;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-md transition-all flex flex-col">
      <div className="w-10 h-10 rounded-lg bg-brand-600 text-white flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="font-semibold text-slate-800">{title}</h3>
      <ul className="mt-3 space-y-1.5 flex-1">
        {points.map((p) => (
          <li key={p} className="flex items-start gap-2 text-sm text-slate-600">
            <FiCheckCircle size={14} className="text-emerald-600 mt-0.5 shrink-0" />
            <span>{p}</span>
          </li>
        ))}
      </ul>
      <Link
        to="/login"
        className="mt-4 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200 rounded-lg px-3 py-1.5 transition-colors"
      >
        <FiLogIn size={14} /> Ingia
      </Link>
      {loginHint && (
        <div className="text-[10px] text-slate-400 text-center mt-1.5 font-mono">
          {loginHint}
        </div>
      )}
    </div>
  );
}

function RoleButton({ to, icon, title, sub }: { to: string; icon: React.ReactNode; title: string; sub: string }) {
  return (
    <Link
      to={to}
      className="bg-white border border-slate-200 rounded-xl p-4 hover:shadow-md hover:border-brand-300 transition-all flex items-center gap-3"
    >
      <div className="w-9 h-9 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-sm font-semibold text-slate-800 truncate">{title}</div>
        <div className="text-[10px] text-slate-500">{sub}</div>
      </div>
      <FiChevronsRight className="ml-auto text-slate-300" size={16} />
    </Link>
  );
}

function Testimonial({ quote, name, role }: { quote: string; name: string; role: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-md transition-all">
      <FiHeart className="text-brand-600 mb-3" size={20} />
      <p className="text-sm text-slate-700 leading-relaxed italic">"{quote}"</p>
      <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold">
          {name.slice(0, 2).toUpperCase()}
        </div>
        <div>
          <div className="text-xs font-semibold text-slate-800">{name}</div>
          <div className="text-[10px] text-slate-500">{role}</div>
        </div>
      </div>
    </div>
  );
}

function FAQ({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 p-4 text-left hover:bg-slate-50 transition-colors"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <FiHelpCircle className="text-brand-600 shrink-0" size={16} />
          {q}
        </span>
        <FiChevronDown
          className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
          size={16}
        />
      </button>
      {open && (
        <div className="px-4 pb-4 text-sm text-slate-600 leading-relaxed">{a}</div>
      )}
    </div>
  );
}