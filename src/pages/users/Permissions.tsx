import {
  FiCheckCircle, FiXCircle, FiShield, FiInfo, FiUser,
  FiDollarSign, FiUsers, FiBriefcase,
} from "react-icons/fi";

// ============================================================
// TYPES
// ============================================================
type Row = {
  role: string;
  label: string;
  description: string;
  write: boolean;
  approve: boolean;
  view: boolean;
  admin: boolean;
};

// ============================================================
// MATRIX — Roles 4 mpya
// ============================================================
const matrix: Row[] = [
  {
    role: "MCHUNGAJI",
    label: "Mchungaji",
    description: "Mchungaji Mkuu wa Mtaa — anaona makanisa yote, anaidhinisha kila kitu.",
    write: true,
    approve: true,
    view: true,
    admin: true,
  },
  {
    role: "MZEE_KIONGOZI",
    label: "Mzee Kiongozi",
    description: "Mzee wa kanisa — anaidhinisha maingizo na maombi ya kanisa lake.",
    write: false,
    approve: true,
    view: true,
    admin: false,
  },
  {
    role: "MHAZINI",
    label: "Mhazini",
    description: "Mweka Hazina — anaingiza matoleo, anaandaa bajeti, anakagua maombi.",
    write: true,
    approve: true,
    view: true,
    admin: false,
  },
  {
    role: "MKUU_WA_UWAKILI",
    label: "Mkuu wa Uwakili",
    description: "Mkaguzi — anaona tu, hawezi kubadilisha chochote. Ni mwangalizi.",
    write: false,
    approve: false,
    view: true,
    admin: false,
  },
];

// ============================================================
// COLORS
// ============================================================
const roleColor: Record<string, string> = {
  MCHUNGAJI: "bg-brand-100 text-brand-800 border-brand-300",
  MZEE_KIONGOZI: "bg-emerald-50 text-emerald-700 border-emerald-200",
  MHAZINI: "bg-amber-50 text-amber-700 border-amber-200",
  MKUU_WA_UWAKILI: "bg-purple-50 text-purple-700 border-purple-200",
};

const roleIcon: Record<string, React.ReactNode> = {
  MCHUNGAJI: <FiUser size={14} />,
  MZEE_KIONGOZI: <FiUsers size={14} />,
  MHAZINI: <FiDollarSign size={14} />,
  MKUU_WA_UWAKILI: <FiBriefcase size={14} />,
};

// ============================================================
// ICON
// ============================================================
function PermIcon({ allowed }: { allowed: boolean }) {
  return allowed ? (
    <FiCheckCircle className="text-emerald-600 mx-auto" size={18} />
  ) : (
    <FiXCircle className="text-red-400 mx-auto" size={18} />
  );
}

// ============================================================
// MAIN
// ============================================================
export default function Permissions() {
  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex items-center gap-2">
        <FiShield className="text-brand-600" size={22} />
        <h1 className="page-title mb-0">Ruhusa (Permissions)</h1>
      </div>

      {/* INFO BANNER */}
      <div className="flex items-start gap-2 bg-brand-50 text-brand-800 text-sm px-3 py-2 rounded-lg border border-brand-200">
        <FiInfo size={16} className="mt-0.5 shrink-0" />
        <span>
          Mfumo una roles <b>4</b> pekee: Mchungaji, Mzee Kiongozi, Mhazini, na
          Mkuu wa Uwakili. Kila role ina ruhusa tofauti.
        </span>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">
                Role
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide text-center">
                Write
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide text-center">
                Approve
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide text-center">
                View
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide text-center">
                Admin
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {matrix.map((r) => (
              <tr key={r.role} className="hover:bg-brand-50/50 transition-colors">
                <td className="p-3">
                  <div className="flex flex-col gap-1">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold tracking-wide w-fit ${roleColor[r.role]}`}
                    >
                      {roleIcon[r.role]}
                      {r.role}
                    </span>
                    <span className="text-xs font-medium text-slate-700 mt-0.5">
                      {r.label}
                    </span>
                    <span className="text-[10px] text-slate-500 leading-tight">
                      {r.description}
                    </span>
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

      {/* LEGEND */}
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

      {/* NOTES */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <div className="font-semibold text-emerald-900 mb-2 flex items-center gap-2">
            <FiCheckCircle size={16} /> Write (Kuandika)
          </div>
          <p className="text-xs text-emerald-800">
            Uwezo wa kuingiza data mpya — maingizo, matumizi, maombi, bajeti.
          </p>
        </div>

        <div className="bg-brand-50 border border-brand-200 rounded-xl p-4">
          <div className="font-semibold text-brand-900 mb-2 flex items-center gap-2">
            <FiCheckCircle size={16} /> Approve (Kuidhinisha)
          </div>
          <p className="text-xs text-brand-800">
            Uwezo wa kuidhinisha maingizo, matumizi, maombi, na kufunga mwezi.
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <div className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
            <FiCheckCircle size={16} /> View (Kuona)
          </div>
          <p className="text-xs text-slate-700">
            Uwezo wa kuona ripoti, statement, na data zote — bila kubadilisha.
          </p>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="font-semibold text-amber-900 mb-2 flex items-center gap-2">
            <FiCheckCircle size={16} /> Admin (Msimamizi)
          </div>
          <p className="text-xs text-amber-800">
            Uwezo wa kusimamia watumiaji, makanisa, mipangilio, na backup.
          </p>
        </div>
      </div>
    </div>
  );
}