import { Link } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import type { Budget } from "../../types";

export default function BudgetList() {
  const [budgets] = useStore<Budget>("budgets", {});
  const years = Object.keys(budgets);
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="page-title">Bajeti za Mwaka</h1>
        <Link to="/budget/new" className="btn-primary">+ Bajeti Mpya</Link>
      </div>
      {years.length === 0 ? (
        <div className="card">Hakuna bajeti bado.</div>
      ) : (
        years.map((y) => (
          <div key={y} className="card flex justify-between">
            <span className="font-semibold">Mwaka {y}</span>
            <span>{Object.keys(budgets[y]).length} idara</span>
          </div>
        ))
      )}
    </div>
  );
}