import { useMemo, useState } from "react";
import {
  FiSliders, FiCalendar, FiArrowUp, FiArrowDown, FiMinus, FiTrendingUp, FiPieChart,
} from "react-icons/fi";
import { useStore } from "../lib/useStore";
import { useActiveChurch } from "../lib/churches";
import { SEC_BREAKDOWN } from "../lib/compute";
import { money } from "../lib/format";
import type { SabbathEntry } from "../types";

function prevMonthISO(m: string, back = 1): string {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 1 - back, 1);
  return d.toISOString().slice(0, 7);
}

export default function Comparisons() {
  const [church] = useActiveChurch();
  const [all] = useStore<SabbathEntry[]>("entries", []);
  const entries = all.filter((e) => e.churchId === church.id);
  const [cm, setCm] = useState(new Date().toISOString().slice(0, 7));
  const [pm, setPm] = useState(prevMonthISO(new Date().toISOString().slice(0, 7)));

  const bC = useMemo(() => SEC_BREAKDOWN(entries.filter((e) => e.month === cm)), [entries, cm]);
  const bP = useMemo(() => SEC_BREAKDOWN(entries.filter((e) => e.month === pm)), [entries, pm]);

  const rows = [
    { label: "Zaka", prev: bP.tithe, cur: bC.tithe },
    { label: "Sadaka SEC", prev: bP.sadakaSEC, cur: bC.sadakaSEC },
    { label: "Makambi", prev: bP.camps, cur: bC.camps },
    { label: "Sadaka Maalum", prev: bP.specials, cur: bC.specials },
  ];

  const grandPrev = bP.total;
  const grandCur = bC.total;
  const grandDiff = grandCur - grandPrev;
  const grandPct = grandPrev > 0 ? (grandDiff / grandPrev) * 100 : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiSliders className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">Ulinganisho wa Miezi</h1>
            <p className="text-xs text-slate-500">{church.name} · {pm} → {cm}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MonthPicker label="Mwezi wa Nyuma" value={pm} onChange={setPm} />
          <MonthPicker label="Mwezi wa Sasa" value={cm} onChange={setCm} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <FiCalendar size={14} /> {pm}
          </div>
          <div className="text-xl font-bold mt-1 text-slate-800">{money(grandPrev)}</div>
        </div>
        <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-4">
          <div className="flex items-center gap-1.5 text-xs font-medium opacity-90">
            <FiCalendar size={14} /> {cm}
          </div>
          <div className="text-xl font-bold mt-1">{money(grandCur)}</div>
        </div>
        <div
          className={`rounded-xl shadow-sm p-4 border ${
            grandDiff > 0
              ? "bg-emerald-50 border-emerald-200"
              : grandDiff < 0
              ? "bg-red-50 border-red-200"
              : "bg-slate-50 border-slate-200"
          }`}
        >
          <div className="text-xs font-medium text-slate-500">Mabadiliko</div>
          <div className="flex items-center gap-2 mt-1">
            <DeltaIcon diff={grandDiff} />
            <span
              className={`text-xl font-bold ${
                grandDiff > 0 ? "text-emerald-700" : grandDiff < 0 ? "text-red-700" : "text-slate-700"
              }`}
            >
              {grandDiff === 0 ? "—" : `${grandDiff > 0 ? "+" : ""}${grandPct.toFixed(1)}%`}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {grandDiff === 0 ? "Hakuna mabadiliko" : `${money(Math.abs(grandDiff))} ${grandDiff > 0 ? "juu" : "chini"}`}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-brand-50">
          <FiTrendingUp size={16} className="text-brand-700" />
          <h2 className="font-semibold text-brand-800 text-sm">Mchanganuo wa Mabadiliko</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase">Kipengele</th>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">{pm}</th>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">{cm}</th>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">Mabadiliko</th>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => {
                const diff = r.cur - r.prev;
                const pct = r.prev > 0 ? (diff / r.prev) * 100 : 0;
                return (
                  <tr key={r.label} className="hover:bg-brand-50/40">
                    <td className="p-3 font-medium text-slate-700">{r.label}</td>
                    <td className="p-3 text-right text-slate-500">{money(r.prev)}</td>
                    <td className="p-3 text-right font-medium text-slate-800">{money(r.cur)}</td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <DeltaIcon diff={diff} />
                        <span className={diff > 0 ? "text-emerald-700" : diff < 0 ? "text-red-700" : "text-slate-500"}>
                          {diff === 0 ? "—" : money(Math.abs(diff))}
                        </span>
                      </div>
                    </td>
                    <td className="p-3 text-right text-xs font-semibold">
                      <span className={diff > 0 ? "text-emerald-700" : diff < 0 ? "text-red-700" : "text-slate-500"}>
                        {diff === 0 ? "0.0%" : `${diff > 0 ? "+" : ""}${pct.toFixed(1)}%`}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-brand-50">
              <tr>
                <td className="p-3 font-bold text-brand-900">JUMLA</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(grandPrev)}</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(grandCur)}</td>
                <td className="p-3 text-right font-bold text-brand-900">
                  <div className="inline-flex items-center gap-1">
                    <DeltaIcon diff={grandDiff} />
                    {grandDiff === 0 ? "—" : money(Math.abs(grandDiff))}
                  </div>
                </td>
                <td className="p-3 text-right font-bold text-brand-900">
                  {grandDiff === 0 ? "0.0%" : `${grandDiff > 0 ? "+" : ""}${grandPct.toFixed(1)}%`}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-4">
        <div className="flex items-center gap-2">
          <FiPieChart size={16} className="text-brand-700" />
          <h2 className="font-semibold text-slate-800 text-sm">Ulinganisho kwa Mchoro</h2>
        </div>
        {rows.map((r) => (
          <BarRow key={r.label} label={r.label} prev={r.prev} cur={r.cur} />
        ))}
        <BarRow label="JUMLA" prev={grandPrev} cur={grandCur} emphasize />
      </div>
    </div>
  );
}

function MonthPicker({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col">
      <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wide">{label}</span>
      <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2 py-1 mt-0.5">
        <FiCalendar className="text-slate-400" size={14} />
        <input type="month" className="bg-transparent outline-none text-sm text-slate-700" value={value} onChange={(e) => onChange(e.target.value)} />
      </div>
    </label>
  );
}

function DeltaIcon({ diff }: { diff: number }) {
  if (diff > 0) return <FiArrowUp size={14} className="text-emerald-600" />;
  if (diff < 0) return <FiArrowDown size={14} className="text-red-600" />;
  return <FiMinus size={14} className="text-slate-400" />;
}

function BarRow({ label, prev, cur, emphasize }: { label: string; prev: number; cur: number; emphasize?: boolean }) {
  const max = Math.max(prev, cur, 1);
  const prevPct = (prev / max) * 100;
  const curPct = (cur / max) * 100;
  const growing = cur > prev;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className={`font-medium ${emphasize ? "text-brand-900" : "text-slate-700"}`}>{label}</span>
        <span className="text-slate-500">
          {growing ? (
            <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
              <FiArrowUp size={11} /> {money(cur - prev)}
            </span>
          ) : cur < prev ? (
            <span className="inline-flex items-center gap-0.5 text-red-700 font-semibold">
              <FiArrowDown size={11} /> {money(prev - cur)}
            </span>
          ) : (
            <span className="text-slate-400">—</span>
          )}
        </span>
      </div>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-slate-400 w-16 shrink-0">Nyuma</span>
          <div className="flex-1 bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div className="h-2.5 bg-slate-400 rounded-full" style={{ width: `${prevPct}%` }} />
          </div>
          <span className="text-[10px] text-slate-500 w-24 text-right shrink-0">{money(prev)}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-brand-600 font-medium w-16 shrink-0">Sasa</span>
          <div className="flex-1 bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div className="h-2.5 bg-brand-500 rounded-full" style={{ width: `${curPct}%` }} />
          </div>
          <span className="text-[10px] font-semibold text-brand-700 w-24 text-right shrink-0">{money(cur)}</span>
        </div>
      </div>
    </div>
  );
}