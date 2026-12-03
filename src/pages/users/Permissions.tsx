import { FiCheckCircle, FiXCircle, FiShield } from "react-icons/fi";

type Row = {
  role: string;
  label: string;
  write: boolean;
  approve: boolean;
  view: boolean;
  admin: boolean;
};

const matrix: Row[] = [
  { role: "MTAa_PASTOR", label: "Mchungaji Mkuu wa Mtaa", write: true, approve: true, view: true, admin: true },
  { role: "TREASURER", label: "Mweka Hazina", write: true, approve: true, view: true, admin: false },
  { role: "ASSISTANT", label: "Msaidizi wa Hazina", write: true, approve: false, view: true, admin: false },
  { role: "PASTOR", label: "Mchungaji wa Kanisa", write: false, approve: true, view: true, admin: false },
  { role: "AUDITOR", label: "Mkaguzi", write: false, approve: false, view: true, admin: false },
  { role: "DEPT_LEADER", label: "Kiongozi wa Idara", write: true, approve: false, view: true, admin: false },
  { role: "BOARD", label: "Baraza la Kanisa", write: false, approve: true, view: true, admin: false },
  { role: "SECRETARY", label: "Katibu wa Baraza", write: false, approve: true, view: true, admin: false },
];

const roleColor: Record<string, string> = {
  MTAa_PASTOR: "bg-brand-100 text-brand-800 border-brand-300",
  TREASURER: "bg-brand-50 text-brand-700 border-brand-200",
  ASSISTANT: "bg-slate-50 text-slate-700 border-slate-200",
  PASTOR: "bg-emerald-50 text-emerald-700 border-emerald-200",
  AUDITOR: "bg-amber-50 text-amber-700 border-amber-200",
  DEPT_LEADER: "bg-indigo-50 text-indigo-700 border-indigo-200",
  BOARD: "bg-purple-50 text-purple-700 border-purple-200",
  SECRETARY: "bg-teal-50 text-teal-700 border-teal-200",
};

function PermIcon({ allowed }: { allowed: boolean }) {
  return allowed ? (
    <FiCheckCircle className="text-emerald-600 mx-auto" size={18} />
  ) : (
    <FiXCircle className="text-red-400 mx-auto" size={18} />
  );
}

export default function Permissions() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <FiShield className="text-brand-600" size={22} />
        <h1 className="page-title mb-0">Ruhusa (Permissions)</h1>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">Role</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide text-center">Write</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide text-center">Approve</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide text-center">View</th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide text-center">Admin</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {matrix.map((r) => (
              <tr key={r.role} className="hover:bg-brand-50/50 transition-colors">
                <td className="p-3">
                  <div className="flex flex-col">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-semibold tracking-wide w-fit ${roleColor[r.role]}`}
                    >
                      {r.role}
                    </span>
                    <span className="text-xs text-slate-500 mt-1">{r.label}</span>
                  </div>
                </td>
                <td className="p-3"><PermIcon allowed={r.write} /></td>
                <td className="p-3"><PermIcon allowed={r.approve} /></td>
                <td className="p-3"><PermIcon allowed={r.view} /></td>
                <td className="p-3"><PermIcon allowed={r.admin} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-4 text-xs text-slate-500">
        <div className="flex items-center gap-1">
          <FiCheckCircle className="text-emerald-600" size={14} />
          <span>Inaruhusiwa</span>
        </div>
        <div className="flex items-center gap-1">
          <FiXCircle className="text-red-400" size={14} />
          <span>Hairuhusiwi</span>
        </div>
      </div>
    </div>
  );
}