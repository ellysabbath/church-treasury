import { useEffect, useMemo, useState } from "react";
import { FiLoader, FiAlertCircle } from "react-icons/fi";
import { api } from "../../lib/api";
import { money } from "../../lib/format";
import { fetchBudgets, type Budget } from "../../lib/budgetsApi";

type Department = { id: string; name: string; is_auto_sadaka: boolean; sort_order: number };

export default function BudgetMonthlySplit() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [budget, setBudget] = useState<Budget | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const churchId = localStorage.getItem("lcts:activeChurchId") || "";
  const year = Number(new URLSearchParams(window.location.search).get("year") || new Date().getFullYear());

  useEffect(() => {
    (async () => {
      setLoading(true);
      setErr("");
      try {
        const [dRes, bs] = await Promise.all([
          api.get("/departments/"),
          fetchBudgets(churchId, year),
        ]);
        setDepartments(Array.isArray(dRes.data) ? dRes.data : dRes.data?.results ?? []);
        setBudget(bs.find((b) => b.year === year) || null);
      } catch (e: any) {
        setErr(e?.response?.data?.detail || "Imeshindwa kupakia.");
      } finally {
        setLoading(false);
      }
    })();
  }, [churchId, year]);

  const amountByDept = useMemo(() => {
    const map: Record<string, number> = {};
    budget?.items.forEach((it) => (map[it.department] = Number(it.amount)));
    return map;
  }, [budget]);

  const active = useMemo(
    () => departments.filter((d) => !d.is_auto_sadaka).sort((a, b) => a.sort_order - b.sort_order),
    [departments]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} /> Inapakia...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="page-title">Mgawanyo wa Miezi — {year}</h1>
      <p className="text-sm text-slate-600">Fomula: Bajeti ya Mwaka ÷ 12</p>

      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" /> <span>{err}</span>
        </div>
      )}

      {!budget && (
        <div className="bg-amber-50 text-amber-800 text-sm px-3 py-2 rounded-lg border border-amber-200">
          Hakuna bajeti ya mwaka {year}. Tengeneza kwanza kwenye "Bajeti Mpya".
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">Idara</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Mwaka</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">Kwa Mwezi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {active.map((a) => {
              const yr = amountByDept[a.id] ?? 0;
              return (
                <tr key={a.id} className="hover:bg-brand-50/50">
                  <td className="p-3">{a.name}</td>
                  <td className="p-3 text-right">{money(yr)}</td>
                  <td className="p-3 text-right">{money(yr / 12)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}