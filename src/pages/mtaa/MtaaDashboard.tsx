import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiLayers, FiHome, FiTrendingUp, FiArrowRight, FiUsers,
  FiDollarSign, FiGift, FiCalendar, FiBriefcase, FiAlertCircle,
} from "react-icons/fi";
import { FaCampground } from "react-icons/fa6";
import { useStore } from "../../lib/useStore";
import { listChurches, setActiveChurchId } from "../../lib/churches";
import { SEC_BREAKDOWN, currentMonth } from "../../lib/compute";
import { money } from "../../lib/format";
import type { SabbathEntry, User, Expense } from "../../types";

export default function MtaaDashboard() {
  const nav = useNavigate();
  const [entries] = useStore<SabbathEntry[]>("entries", []);
  const [users] = useStore<User[]>("users", []);
  const [expenses] = useStore<Expense[]>("expenses", []);
  const churches = listChurches();
  const month = currentMonth();

  const perChurch = useMemo(() => {
    return churches.map((c) => {
      const ce = entries.filter((e) => e.churchId === c.id && e.month === month);
      const cexp = expenses.filter(
        (x) => x.churchId === c.id && x.month === month
      );
      return {
        church: c,
        breakdown: SEC_BREAKDOWN(ce),
        sabbaths: ce.length,
        staff: users.filter((u) => u.churchId === c.id).length,
        expenses: cexp.reduce((s, x) => s + x.amount, 0),
      };
    });
  }, [churches, entries, users, expenses, month]);

  const grandTotal = perChurch.reduce((s, x) => s + x.breakdown.total, 0);
  const grandTithe = perChurch.reduce((s, x) => s + x.breakdown.tithe, 0);
  const grandSadaka = perChurch.reduce((s, x) => s + x.breakdown.sadakaSEC, 0);
  const grandCamps = perChurch.reduce((s, x) => s + x.breakdown.camps, 0);
  const totalStaff = perChurch.reduce((s, x) => s + x.staff, 0);
  const totalSabbaths = perChurch.reduce((s, x) => s + x.sabbaths, 0);

  const active = perChurch.filter((x) => x.sabbaths > 0).length;
  const inactive = perChurch.filter((x) => x.sabbaths === 0).length;

  const openChurch = (id: string) => {
    setActiveChurchId(id);
    nav("/");
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiLayers className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">Mtaa Dashboard</h1>
            <p className="text-xs text-slate-500">
              {churches.length} makanisa · {totalStaff} watumiaji · Mwezi: {month}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-lg px-2.5 py-1 w-fit">
          <FiCalendar size={14} /> {month}
        </span>
      </div>

      {/* Grand total banner */}
      <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-5">
        <div className="text-sm opacity-90">Jumla Kuu ya Amana (Makanisa Yote)</div>
        <div className="text-3xl font-bold mt-1">{money(grandTotal)}</div>
        <div className="text-xs opacity-80 mt-1">
          Sabato {totalSabbaths} zimeingizwa · Mwezi: {month}
        </div>
      </div>

      {/* Grand stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat icon={<FiDollarSign size={18} />} label="Zaka" value={money(grandTithe)} />
        <Stat icon={<FiTrendingUp size={18} />} label="Sadaka 50%" value={money(grandSadaka)} />
        <Stat icon={<FaCampground size={18} />} label="Makambi" value={money(grandCamps)} />
        <Stat icon={<FiHome size={18} />} label="Makanisa" value={String(churches.length)} />
      </div>

      {/* Status strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <div className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
            <FiTrendingUp size={14} /> Makanisa Yaliyowasilisha
          </div>
          <div className="text-xl font-bold mt-1 text-emerald-800">{active}</div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="text-xs font-medium text-red-700 flex items-center gap-1.5">
            <FiAlertCircle size={14} /> Hayajawasilisha
          </div>
          <div className="text-xl font-bold mt-1 text-red-800">{inactive}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <FiUsers size={14} /> Watumiaji Wote
          </div>
          <div className="text-xl font-bold mt-1 text-slate-800">{totalStaff}</div>
        </div>
      </div>

      {/* Per-church cards */}
      <div>
        <h2 className="font-semibold text-slate-800 text-sm mb-2 flex items-center gap-2">
          <FiBriefcase size={15} className="text-brand-600" />
          Makanisa — {month}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {perChurch.map(({ church, breakdown, sabbaths, staff, expenses }) => (
            <button
              key={church.id}
              onClick={() => openChurch(church.id)}
              className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 hover:shadow-md hover:border-brand-300 transition-all text-left"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
                    <FiHome size={18} />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800 text-sm">{church.name}</div>
                    <div className="text-[10px] text-slate-500">{church.code}</div>
                  </div>
                </div>
                <FiArrowRight className="text-slate-400" size={14} />
              </div>

              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 flex items-center gap-1">
                    <FiTrendingUp size={11} /> Amana
                  </span>
                  <span className="font-semibold text-slate-800">{money(breakdown.total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 flex items-center gap-1">
                    <FiDollarSign size={11} /> Zaka
                  </span>
                  <span className="text-slate-700">{money(breakdown.tithe)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 flex items-center gap-1">
                    <FiGift size={11} /> Sadaka 50%
                  </span>
                  <span className="text-slate-700">{money(breakdown.sadakaSEC)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 flex items-center gap-1">
                    <FaCampground size={11} /> Makambi
                  </span>
                  <span className="text-slate-700">{money(breakdown.camps)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-1.5 mt-1.5">
                  <span className="text-slate-500 flex items-center gap-1">
                    <FiUsers size={11} /> Watumiaji
                  </span>
                  <span className="text-slate-700">{staff}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 flex items-center gap-1">
                    <FiBriefcase size={11} /> Sabato
                  </span>
                  <span
                    className={
                      sabbaths > 0 ? "text-emerald-700 font-medium" : "text-red-600 font-medium"
                    }
                  >
                    {sabbaths}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="text-center text-xs text-slate-500">
        Bonyeza kanisa kuhamia kwenye dashboard yake.
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span className="text-brand-600">{icon}</span>
        {label}
      </div>
      <div className="text-lg font-bold mt-1 text-slate-800">{value}</div>
    </div>
  );
}