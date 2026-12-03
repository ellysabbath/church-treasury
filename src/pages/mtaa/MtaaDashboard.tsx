import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiLayers, FiHome, FiTrendingUp, FiArrowRight, FiUsers } from "react-icons/fi";
import { useStore } from "../../lib/useStore";
import { listChurches, setActiveChurchId } from "../../lib/churches";
import { currentUser } from "../../lib/auth";
import { SEC_BREAKDOWN, currentMonth } from "../../lib/compute";
import { money } from "../../lib/format";
import type { SabbathEntry, User } from "../../types";

export default function MtaaDashboard() {
  const me = currentUser();
  const nav = useNavigate();

  if (me?.role !== "MTAa_PASTOR") {
    return (
      <div className="card text-red-700">
        Huna ruhusa kuona ukurasa huu. Ni wa Mchungaji Mkuu wa Mtaa pekee.
      </div>
    );
  }

  const [entries] = useStore<SabbathEntry[]>("entries", []);
  const [users] = useStore<User[]>("users", []);
  const churches = listChurches();
  const month = currentMonth();

  const perChurch = useMemo(() => {
    return churches.map((c) => {
      const ce = entries.filter((e) => e.churchId === c.id && e.month === month);
      return {
        church: c,
        breakdown: SEC_BREAKDOWN(ce),
        staff: users.filter((u) => u.churchId === c.id).length,
      };
    });
  }, [churches, entries, users, month]);

  const grandTotal = perChurch.reduce((s, x) => s + x.breakdown.total, 0);

  const openChurch = (id: string) => {
    setActiveChurchId(id);
    nav("/");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <FiLayers className="text-brand-600" size={22} />
        <div>
          <h1 className="page-title mb-0">Mtaa Dashboard</h1>
          <p className="text-xs text-slate-500">
            {churches.length} makanisa · Mwezi: {month}
          </p>
        </div>
      </div>

      <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-5">
        <div className="text-sm opacity-90">Jumla Kuu ya Amana (Makanisa Yote)</div>
        <div className="text-3xl font-bold mt-1">{money(grandTotal)}</div>
        <div className="text-xs opacity-80 mt-1">Mwezi: {month}</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {perChurch.map(({ church, breakdown, staff }) => (
          <button
            key={church.id}
            onClick={() => openChurch(church.id)}
            className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 hover:shadow-md hover:border-brand-200 transition-all text-left"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
                  <FiHome size={16} />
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
                  <FiUsers size={11} /> Watumiaji
                </span>
                <span className="font-semibold text-slate-800">{staff}</span>
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="text-center text-xs text-slate-500">
        Bonyeza kanisa kuhamia kwenye dashboard yake.
      </div>
    </div>
  );
}