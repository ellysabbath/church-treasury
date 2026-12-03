import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { ACCOUNTS } from "../../lib/accounts";
import type { Budget } from "../../types";

export default function BudgetNew() {
  const [budgets, setBudgets] = useStore<Budget>("budgets", {});
  const nav = useNavigate();
  const [year, setYear] = useState(String(new Date().getFullYear() + 1));
  const [values, setValues] = useState<Record<string, number>>({});
  const save = () => { setBudgets({ ...budgets, [year]: values }); nav("/budget"); };
  return (
    <div className="space-y-4">
      <h1 className="page-title">Bajeti Mpya</h1>
      <label className="block max-w-xs">
        <span className="text-xs">Mwaka</span>
        <input className="input" value={year} onChange={(e) => setYear(e.target.value)} />
      </label>
      <div className="card grid grid-cols-1 md:grid-cols-2 gap-2">
        {ACCOUNTS.filter((a) => !a.isAutoSadaka).map((a) => (
          <div key={a.id} className="flex items-center gap-2">
            <span className="text-sm flex-1">{a.name}</span>
            <input type="number" className="input w-32" value={values[a.id] ?? 0}
              onChange={(e) => setValues({ ...values, [a.id]: Number(e.target.value) })} />
          </div>
        ))}
      </div>
      <button className="btn-primary" onClick={save}>Hifadhi Bajeti</button>
    </div>
  );
}