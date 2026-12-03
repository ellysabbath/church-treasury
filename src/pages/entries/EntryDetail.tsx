import { useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  FiArrowLeft, FiCheckCircle, FiClock, FiFileText,
  FiDollarSign, FiTrendingUp, FiGift,
  FiBriefcase, FiCheck, FiX, FiAlertCircle, FiUser,
} from "react-icons/fi";
import { useStore } from "../../lib/useStore";
import { ACCOUNTS } from "../../lib/accounts";
import { money, dateFmt } from "../../lib/format";
import { log } from "../../lib/audit";
import type { SabbathEntry } from "../../types";
import { FaCampground } from "react-icons/fa6";

export default function EntryDetail() {
  const { id } = useParams();
  const [entries, setEntries] = useStore<SabbathEntry[]>("entries", []);
  const nav = useNavigate();
  const [confirming, setConfirming] = useState(false);

  const e = entries.find((x) => x.id === id);

  const secTotal = useMemo(() => {
    if (!e) return 0;
    const specials = e.specialOfferings.reduce((s, x) => s + x.amount, 0);
    return e.tithe + e.sadakaTotal * 0.5 + e.campsSEC + specials;
  }, [e]);

  const churchTotal = useMemo(() => {
    if (!e) return 0;
    return (
      e.sadakaTotal * 0.5 +
      e.campsLocal +
      Object.values(e.departmentIncomes).reduce((s, x) => s + x, 0)
    );
  }, [e]);

  if (!e) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-400">
        <FiAlertCircle size={40} className="mx-auto mb-2 text-slate-300" />
        <p className="text-sm">Ingizo hili halipo.</p>
        <Link to="/entries" className="btn mt-4 inline-block">Rudi kwenye orodha</Link>
      </div>
    );
  }

  const approve = () => {
    const next = entries.map((x) =>
      x.id === id
        ? { ...x, approvedBy: "Mchungaji", approvedAt: new Date().toISOString(), closed: true }
        : x
    );
    setEntries(next);
    log("APPROVE", "entry", id!);
    nav("/entries");
  };

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-slate-500 print:hidden">
        <Link to="/entries" className="inline-flex items-center gap-1 hover:text-brand-600 transition-colors">
          <FiArrowLeft size={14} /> Sabbath Entries
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-700 font-medium">{dateFmt(e.date)}</span>
      </div>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiFileText className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">Ingizo la {dateFmt(e.date)}</h1>
            <p className="text-xs text-slate-500">Sabato ya {e.sabbathNumber} · Risiti {e.receiptNo || "—"}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {e.closed ? (
            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium px-2.5 py-1 rounded-lg">
              <FiCheckCircle size={14} /> Imefungwa
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 text-xs font-medium px-2.5 py-1 rounded-lg">
              <FiClock size={14} /> Wazi
            </span>
          )}
        </div>
      </div>

      {/* Two grand total cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-5">
          <div className="text-sm opacity-90 flex items-center gap-1.5">
            <FiTrendingUp size={16} /> Jumla ya Amana (SEC)
          </div>
          <div className="text-2xl font-bold mt-1">{money(secTotal)}</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="text-sm text-slate-500 flex items-center gap-1.5">
            <FiBriefcase size={16} /> Jumla ya Kanisa Mahalia
          </div>
          <div className="text-2xl font-bold mt-1 text-slate-800">{money(churchTotal)}</div>
        </div>
      </div>

      {/* SEC breakdown */}
      <Section title="Mgawanyo wa Amana (SEC)" icon={<FiTrendingUp size={16} />}>
        <Row icon={<FiDollarSign size={14} />} label="Zaka (100%)" value={money(e.tithe)} />
        <Row icon={<FiTrendingUp size={14} />} label="Sadaka 50% (SEC)" value={money(e.sadakaTotal * 0.5)} />
        <Row icon={<FaCampground size={14} />} label="Makambi (SEC)" value={money(e.campsSEC)} />
        {e.specialOfferings.length > 0 && (
          <>
            <div className="px-4 py-2 bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Sadaka Maalum
            </div>
            {e.specialOfferings.map((s, i) => (
              <Row
                key={i}
                icon={<FiGift size={14} />}
                label={s.name || `Sadaka Maalum ${i + 1}`}
                value={money(s.amount)}
              />
            ))}
          </>
        )}
        <div className="flex justify-between items-center px-4 py-3 bg-brand-50 border-t border-brand-100">
          <span className="font-semibold text-brand-900">JUMLA (SEC)</span>
          <span className="font-bold text-brand-900">{money(secTotal)}</span>
        </div>
      </Section>

      {/* Church breakdown */}
      <Section title="Mgawanyo wa Kanisa Mahalia" icon={<FiBriefcase size={16} />}>
        <Row icon={<FiTrendingUp size={14} />} label="Sadaka 50% (Kanisa)" value={money(e.sadakaTotal * 0.5)} />
        <Row icon={<FaCampground size={14} />} label="Makambi (Local)" value={money(e.campsLocal)} />
        {Object.entries(e.departmentIncomes).filter(([, v]) => v > 0).length > 0 ? (
          <>
            <div className="px-4 py-2 bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Mapato kwa Akaunti
            </div>
            {Object.entries(e.departmentIncomes)
              .filter(([, v]) => v > 0)
              .map(([accId, v]) => {
                const acc = ACCOUNTS.find((a) => a.id === accId);
                return (
                  <Row
                    key={accId}
                    icon={<FiBriefcase size={14} />}
                    label={acc?.name ?? accId}
                    value={money(v)}
                  />
                );
              })}
          </>
        ) : null}
        <div className="flex justify-between items-center px-4 py-3 bg-brand-50 border-t border-brand-100">
          <span className="font-semibold text-brand-900">JUMLA (Kanisa)</span>
          <span className="font-bold text-brand-900">{money(churchTotal)}</span>
        </div>
      </Section>

      {/* Metadata */}
      <Section title="Taarifa za Kumbukumbu" icon={<FiUser size={16} />}>
        <Row label="Aliyeweka" value={e.enteredBy} />
        <Row label="Aliyeidhinisha" value={e.approvedBy ?? "—"} />
        <Row
          label="Tarehe ya kuidhinisha"
          value={e.approvedAt ? dateFmt(e.approvedAt) : "—"}
        />
      </Section>

      {/* Approve action */}
      {!e.closed && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 print:hidden">
          <div className="text-sm text-slate-600">
            Ingizo hili bado halijafungwa. Idhinisha ili kuifunga na kupeleka kwenye ripoti.
          </div>
          {!confirming ? (
            <button className="btn-success inline-flex items-center gap-1" onClick={() => setConfirming(true)}>
              <FiCheck size={16} /> Idhinisha & Funga
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Una uhakika?</span>
              <button className="btn-success inline-flex items-center gap-1" onClick={approve}>
                <FiCheck size={14} /> Ndiyo
              </button>
              <button className="btn inline-flex items-center gap-1" onClick={() => setConfirming(false)}>
                <FiX size={14} /> Hapana
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Section({
  title, icon, children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-brand-50">
        <span className="text-brand-700">{icon}</span>
        <h2 className="font-semibold text-brand-800 text-sm">{title}</h2>
      </div>
      <div className="divide-y divide-slate-100">{children}</div>
    </div>
  );
}

function Row({
  icon, label, value,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-brand-50/40 transition-colors">
      <span className="text-slate-600 flex items-center gap-2">
        {icon && <span className="text-slate-400">{icon}</span>}
        {label}
      </span>
      <span className="font-medium text-slate-800">{value}</span>
    </div>
  );
}