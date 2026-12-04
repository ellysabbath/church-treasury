import { type  ReactNode } from "react";

export default function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-brand-50 text-left">
          <tr>
            {head.map((h) => (
              <th key={h} className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}