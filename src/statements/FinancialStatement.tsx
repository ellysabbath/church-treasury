import { useStore } from "../lib/useStore";
import { SEC_BREAKDOWN, sadakaSplit, currentMonth } from "../lib/compute";
import { ACCOUNTS } from "../lib/accounts";
import { deptBalance } from "../lib/compute";
import { money } from "../lib/format";
import type { SabbathEntry, Expense } from "../types";

export default function FinancialStatement() {
  const [entries] = useStore<SabbathEntry[]>("entries", []);
  const [expenses] = useStore<Expense[]>("expenses", []);
  const m = currentMonth();
  const me = entries.filter((e) => e.month === m);
  const b = SEC_BREAKDOWN(me);
  const totalExpenses = expenses.filter((x) => x.month === m).reduce((s, x) => s + x.amount, 0);
  return (
    <div className="space-y-4">
      <h1 className="page-title">Financial Statement — {m}</h1>
      <div className="card">
        <div className="font-semibold mb-2">Mapato Yote</div>
        <div className="grid grid-cols-2 gap-1 text-sm">
          <span>Zaka</span><span className="text-right">{money(b.tithe)}</span>
          <span>Sadaka (Kanisa)</span><span className="text-right">{money(me.reduce((s,e)=>s+sadakaSplit(e.sadakaTotal).local,0))}</span>
          <span>Makambi</span><span className="text-right">{money(b.camps)}</span>
          <span>Sadaka Maalum</span><span className="text-right">{money(b.specials)}</span>
        </div>
      </div>
      <div className="card">
        <div className="font-semibold mb-2">Matumizi Yote</div>
        <div className="text-sm">{money(totalExpenses)}</div>
      </div>
      <div className="card">
        <div className="font-semibold mb-2">Muhtasari wa Kila Idara</div>
        {ACCOUNTS.map((a) => {
          const x = deptBalance(a, m, entries, expenses, 0);
          return <div key={a.id} className="flex justify-between text-sm border-t py-1"><span>{a.name}</span><span>{money(x.closing)}</span></div>;
        })}
      </div>
    </div>
  );
}