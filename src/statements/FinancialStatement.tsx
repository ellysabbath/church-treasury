import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiFileText, FiCalendar, FiPrinter, FiTrendingUp, FiTrendingDown,
  FiBriefcase, FiPieChart, FiArrowRight,
} from "react-icons/fi";
import { useStore } from "../lib/useStore";
import { useActiveChurch } from "../lib/churches";
import { ACCOUNTS } from "../lib/accounts";
import { SEC_BREAKDOWN, sadakaSplit, deptBalance, currentMonth } from "../lib/compute";
import { money } from "../lib/format";
import type { SabbathEntry, Expense } from "../types";

export default function FinancialStatement() {
  const [church] = useActiveChurch();
  const [allEntries] = useStore<SabbathEntry[]>("entries", []);
  const [allExpenses] = useStore<Expense[]>("expenses", []);
  const entries = allEntries.filter((e) => e.churchId === church.id);
  const expenses = allExpenses.filter((e) => e.churchId === church.id);
  const [m, setM] = useState(currentMonth());

  const me = useMemo(() => entries.filter((e) => e.month === m), [entries, m]);
  const mExpenses = useMemo(() => expenses.filter((x) => x.month === m), [expenses, m]);

  const b = useMemo(() => SEC_BREAKDOWN(me), [me]);
  const sadakaChurch = useMemo(() => me.reduce((s, e) => s + sadakaSplit(e.sadakaTotal).local, 0), [me]);
  const totalExpenses = useMemo(() => mExpenses.reduce((s, x) => s + x.amount, 0), [mExpenses]);

  const totalIncome = b.tithe + sadakaChurch + b.camps + b.specials;
  const netBalance = totalIncome - totalExpenses;

  const deptRows = useMemo(
    () => ACCOUNTS.map((a) => ({ account: a, balance: deptBalance(a, m, entries, expenses, 0) })),
    [m, entries, expenses]
  );

  const grandOpening = deptRows.reduce((s, r) => s + r.balance.opening, 0);
  const grandIncome = deptRows.reduce((s, r) => s + r.balance.income, 0);
  const grandSpent = deptRows.reduce((s, r) => s + r.balance.spent, 0);
  const grandClosing = deptRows.reduce((s, r) => s + r.balance.closing, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiFileText className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">Financial Statement</h1>
            <p className="text-xs text-slate-500">{church.name} · {church.address}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2 py-1">
            <FiCalendar className="text-slate-400" size={14} />
            <input type="month" className="bg-transparent outline-none text-sm text-slate-700" value={m} onChange={(e) => setM(e.target.value)} />
          </div>
          <button className="btn inline-flex items-center gap-1" onClick={() => window.print()}>
            <FiPrinter size={14} /> Chapisha
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <SummaryCard icon={<FiTrendingUp size={18} />} label="Mapato Yote" value={money(totalIncome)} tone="green" />
        <SummaryCard icon={<FiTrendingDown size={18} />} label="Matumizi Yote" value={money(totalExpenses)} tone="red" />
        <SummaryCard icon={<FiPieChart size={18} />} label="Salio" value={money(netBalance)} tone={netBalance >= 0 ? "brand" : "red"} />
      </div>

      <Section title="Mapato Yote" icon={<FiTrendingUp size={16} />}>
        <Row label="Zaka (SEC)" value={money(b.tithe)} />
        <Row label="Sadaka — Sehemu ya Kanisa (50%)" value={money(sadakaChurch)} />
        <Row label="Makambi (SEC)" value={money(b.camps)} />
        <Row label="Sadaka Maalum" value={money(b.specials)} />
        <Row label="JUMLA YA MAPATO" value={money(totalIncome)} bold />
      </Section>

      <Section title="Matumizi Yote" icon={<FiTrendingDown size={16} />}>
        {mExpenses.length === 0 ? (
          <div className="px-4 py-3 text-sm text-slate-400">Hakuna matumizi mwezi huu.</div>
        ) : (
          mExpenses.map((x) => {
            const acc = ACCOUNTS.find((a) => a.id === x.departmentId);
            return (
              <Row
                key={x.id}
                label={`${acc?.name ?? x.departmentId} — ${x.reason || "matumizi"}`}
                value={money(x.amount)}
              />
            );
          })
        )}
        <Row label="JUMLA YA MATUMIZI" value={money(totalExpenses)} bold />
      </Section>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-brand-50">
          <FiBriefcase size={16} className="text-brand-700" />
          <h2 className="font-semibold text-brand-800 text-sm">Muhtasari wa Kila Idara</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase">Idara</th>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">Salio Lililopita</th>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">Mapato</th>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">Matumizi</th>
                <th className="p-3 font-semibold text-slate-700 text-xs uppercase text-right">Salio la Mwisho</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deptRows.map(({ account, balance }) => (
                <tr key={account.id} className="hover:bg-brand-50/40">
                  <td className="p-3">
                    <Link to={`/church/${account.id}`} className="inline-flex items-center gap-1 text-slate-700 hover:text-brand-700">
                      {account.name}
                      <FiArrowRight size={12} />
                    </Link>
                  </td>
                  <td className="p-3 text-right text-slate-500">{money(balance.opening)}</td>
                  <td className="p-3 text-right text-emerald-700 font-medium">{money(balance.income)}</td>
                  <td className="p-3 text-right text-red-700 font-medium">{money(balance.spent)}</td>
                  <td className="p-3 text-right font-semibold text-slate-800">{money(balance.closing)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-brand-50">
              <tr>
                <td className="p-3 font-bold text-brand-900">JUMLA</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(grandOpening)}</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(grandIncome)}</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(grandSpent)}</td>
                <td className="p-3 text-right font-bold text-brand-900">{money(grandClosing)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="hidden print:block mt-10">
        <div className="text-center text-xs mb-6">
          <div className="font-bold text-base">{church.name}</div>
          <div>{church.address}</div>
          <div>Financial Statement · {m}</div>
        </div>
        <div className="grid grid-cols-3 gap-6 text-xs text-center">
          <div className="border-t pt-1">Mweka Hazina</div>
          <div className="border-t pt-1">Mchungaji</div>
          <div className="border-t pt-1">Katibu</div>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: string; tone: "brand" | "green" | "red" }) {
  const toneMap = {
    brand: "bg-gradient-to-r from-brand-600 to-brand-500 text-white",
    green: "bg-emerald-50 border-emerald-200 text-emerald-800",
    red: "bg-red-50 border-red-200 text-red-800",
  };
  return (
    <div className={`rounded-xl shadow-sm p-4 ${toneMap[tone]} ${tone === "brand" ? "" : "border"}`}>
      <div className="flex items-center gap-1.5 text-xs font-medium opacity-80">
        {icon}
        {label}
      </div>
      <div className="text-xl font-bold mt-1">{value}</div>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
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

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex items-center justify-between px-4 py-2.5 text-sm ${bold ? "bg-brand-50 font-bold text-brand-900" : "hover:bg-brand-50/40"}`}>
      <span className={bold ? "" : "text-slate-600"}>{label}</span>
      <span className={bold ? "" : "font-medium text-slate-800"}>{value}</span>
    </div>
  );
}