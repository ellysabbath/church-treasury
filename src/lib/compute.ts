import type { SabbathEntry, Expense, BudgetTransfer, Account } from "../types";

export const filterByChurch = <T extends { churchId: string }>(
  list: T[],
  churchId: string
): T[] => list.filter((x) => x.churchId === churchId);

export const SEC_TOTAL = (entries: SabbathEntry[]) =>
  entries.reduce((sum, e) => {
    const sadakaSEC = e.sadakaTotal * 0.5;
    const specials = e.specialOfferings.reduce((s, x) => s + x.amount, 0);
    return sum + e.tithe + sadakaSEC + e.campsSEC + specials;
  }, 0);

export const SEC_BREAKDOWN = (entries: SabbathEntry[]) => {
  let tithe = 0, sadakaSEC = 0, camps = 0, specials = 0;
  for (const e of entries) {
    tithe += e.tithe;
    sadakaSEC += e.sadakaTotal * 0.5;
    camps += e.campsSEC;
    specials += e.specialOfferings.reduce((s, x) => s + x.amount, 0);
  }
  return {
    tithe, sadakaSEC, camps, specials,
    total: tithe + sadakaSEC + camps + specials,
  };
};

export const sadakaSplit = (sadakaTotal: number) => ({
  sec: sadakaTotal * 0.5,
  local: sadakaTotal * 0.5,
});

export const deptBalance = (
  dept: Account,
  month: string,
  entries: SabbathEntry[],
  expenses: Expense[],
  prevBalance: number,
  transfers: BudgetTransfer[] = []
) => {
  const income =
    entries
      .filter((e) => e.month === month)
      .reduce((s, e) => s + (e.departmentIncomes[dept.id] ?? 0), 0) +
    entries
      .filter((e) => e.month === month)
      .reduce((s, e) => (dept.isAutoSadaka ? s + e.sadakaTotal * 0.5 : s), 0);

  const spent = expenses
    .filter((x) => x.month === month && x.departmentId === dept.id)
    .reduce((s, x) => s + x.amount, 0);

  const transferIn = transfers
    .filter((t) => t.toId === dept.id && t.date.startsWith(month))
    .reduce((s, t) => s + t.amount, 0);

  const transferOut = transfers
    .filter((t) => t.fromId === dept.id && t.date.startsWith(month))
    .reduce((s, t) => s + t.amount, 0);

  return {
    opening: prevBalance,
    income: income + transferIn - transferOut,
    spent,
    closing: prevBalance + income + transferIn - transferOut - spent,
  };
};

export const budgetStatus = (spent: number, budget: number) => {
  if (budget <= 0) return { pct: 0, label: "CHINI", color: "green" };
  const pct = (spent / budget) * 100;
  if (pct < 50) return { pct, label: "CHINI", color: "green" };
  if (pct < 90) return { pct, label: "SAWA", color: "yellow" };
  if (pct <= 100) return { pct, label: "KARIBU KUJAA", color: "orange" };
  return { pct, label: "IMEZIDI", color: "red" };
};

export const currentMonth = () => new Date().toISOString().slice(0, 7);