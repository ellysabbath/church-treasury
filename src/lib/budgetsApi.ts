// ============================================================
// src/lib/budgetsApi.ts
// ============================================================
import { api } from "./api";

// ------------------------------------------------------------
// TYPES
// ------------------------------------------------------------
export type BudgetItem = {
  department: string;
  department_name: string;
  amount: string | number;
};

export type Budget = {
  id: string;
  church: string;
  year: number;
  status: string;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  items: BudgetItem[];
};

export type Department = {
  id: string;
  name: string;
  description?: string;
  is_auto_sadaka: boolean;
  sort_order: number;
};

export type Church = {
  id: string;
  name: string;
  code: string;
};

export type Expense = {
  id: string;
  church: string;
  date: string;
  month: string;
  department: string;
  amount: string | number;
  reason?: string;
};

export type BudgetTransfer = {
  id: string;
  church: string;
  from_dept: string;
  to_dept: string;
  from_dept_name?: string;
  to_dept_name?: string;
  amount: string | number;
  reason: string;
  approved_by: string | null;
  date: string;
  created_at?: string;
};

export type AutoGenerateBudgetResponse = {
  budget: Budget;
  created_items: number;
  source_year: number;
};

// ------------------------------------------------------------
// HELPERS
// ------------------------------------------------------------
function unwrapList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (
    typeof data === "object" &&
    data !== null &&
    "results" in data &&
    Array.isArray((data as { results?: unknown }).results)
  ) {
    return (data as { results: T[] }).results;
  }
  return [];
}

// ------------------------------------------------------------
// BUDGETS
// ------------------------------------------------------------
export async function fetchBudgets(
  churchId: string,
  year?: number
): Promise<Budget[]> {
  const params: Record<string, string | number> = { church: churchId };
  if (year) params.year = year;
  const { data } = await api.get("/budgets/", { params });
  return unwrapList<Budget>(data);
}

export async function createBudget(payload: {
  church: string;
  year: number;
  status?: string;
  items: { department: string; amount: number | string }[];
}): Promise<Budget> {
  const { data } = await api.post("/budgets/", payload);
  return data as Budget;
}

export async function updateBudget(
  id: string,
  payload: Partial<{
    status: string;
    items: { department: string; amount: number | string }[];
  }>
): Promise<Budget> {
  const { data } = await api.patch(`/budgets/${id}/`, payload);
  return data as Budget;
}

export async function autoGenerateBudget(payload: {
  church: string;
  year: number;
  adjustment_percent?: number;
  copy_status?: boolean;
  overwrite?: boolean;
  ensure_all_departments?: boolean;
}): Promise<AutoGenerateBudgetResponse> {
  const { data } = await api.post("/budgets/auto-generate/", payload);
  return data as AutoGenerateBudgetResponse;
}

// ------------------------------------------------------------
// DEPARTMENTS
// ------------------------------------------------------------
export async function fetchDepartments(): Promise<Department[]> {
  const { data } = await api.get("/departments/");
  return unwrapList<Department>(data);
}

// ------------------------------------------------------------
// CHURCHES
// ------------------------------------------------------------
export async function fetchChurches(): Promise<Church[]> {
  const { data } = await api.get("/churches/");
  return unwrapList<Church>(data);
}

// ------------------------------------------------------------
// EXPENSES
// ------------------------------------------------------------
export async function fetchExpenses(
  churchId: string,
  month?: string
): Promise<Expense[]> {
  const params: Record<string, string> = { church: churchId };
  if (month) params.month = month;
  const { data } = await api.get("/expenses/", { params });
  return unwrapList<Expense>(data);
}

// ------------------------------------------------------------
// TRANSFERS
// ------------------------------------------------------------
export async function fetchTransfers(
  churchId: string
): Promise<BudgetTransfer[]> {
  const { data } = await api.get("/transfers/", {
    params: { church: churchId },
  });
  return unwrapList<BudgetTransfer>(data);
}

export async function createTransfer(payload: {
  church: string;
  from_dept: string;
  to_dept: string;
  amount: number;
  reason: string;
  approved_by?: string | null;
  date: string;
}): Promise<BudgetTransfer> {
  const { data } = await api.post("/transfers/", payload);
  return data as BudgetTransfer;
}

export async function deleteTransfer(id: string): Promise<void> {
  await api.delete(`/transfers/${id}/`);
}