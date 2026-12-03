import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { money, currentMonth } from "../../lib/format";
import StatCard from "../../components/StatCard";
import type { Expense } from "../../types";

export default function BankCash() {
  const [church] = useActiveChurch();
  const [all] = useStore<Expense[]>("expenses", []);
  const expenses = all.filter((e) => e.churchId === church.id);
  const m = currentMonth();
  const me = expenses.filter((x) => x.month === m);
  const cash = me.filter((x) => x.paymentMethod === "CASH").reduce((s, x) => s + x.amount, 0);
  const bank = me.filter((x) => x.paymentMethod === "BANK").reduce((s, x) => s + x.amount, 0);

  return (
    <div className="space-y-4">
      <h1 className="page-title">Fedha Benki vs Mkononi — {church.name} ({m})</h1>
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Matumizi kwa Cash" value={money(cash)} tone="yellow" />
        <StatCard label="Matumizi kwa Benki" value={money(bank)} tone="blue" />
      </div>
    </div>
  );
}