import { useMemo, useState } from "react";
import type { ReactElement } from "react";

import {
  FiActivity,
  FiClock,
  FiUser,
  FiSearch,
  FiPlusCircle,
  FiEdit,
  FiTrash2,
  FiCheckCircle,
  FiXCircle,
  FiRefreshCw,
  FiInbox,
} from "react-icons/fi";

import { getAudit } from "../../lib/audit";
import { useActiveChurch } from "../../lib/churches";
import { currentUser } from "../../lib/auth";

const actionIcon: Record<string, ReactElement> = {
  CREATE: <FiPlusCircle className="text-emerald-600" size={16} />,
  UPDATE: <FiEdit className="text-amber-600" size={16} />,
  DELETE: <FiTrash2 className="text-red-600" size={16} />,
  APPROVE: <FiCheckCircle className="text-brand-600" size={16} />,
  STATUS: <FiRefreshCw className="text-indigo-600" size={16} />,
  REJECT: <FiXCircle className="text-red-600" size={16} />,
};

const actionColor: Record<string, string> = {
  CREATE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  UPDATE: "bg-amber-50 text-amber-700 border-amber-200",
  DELETE: "bg-red-50 text-red-700 border-red-200",
  APPROVE: "bg-brand-50 text-brand-700 border-brand-200",
  STATUS: "bg-indigo-50 text-indigo-700 border-indigo-200",
  REJECT: "bg-red-50 text-red-700 border-red-200",
};

const actionLabel: Record<string, string> = {
  CREATE: "Uundaji",
  UPDATE: "Marekebisho",
  DELETE: "Ufutaji",
  APPROVE: "Uidhinishaji",
  STATUS: "Mabadiliko ya Hali",
  REJECT: "Kukataliwa",
};

export default function AuditLog() {
  const me = currentUser();
  const [church] = useActiveChurch();

  const all = getAudit();

  const list =
    me?.role === "MTAa_PASTOR"
      ? all
      : all.filter((e) => e.churchId === church.id);

  const [q, setQ] = useState("");
  const [actionFilter, setActionFilter] = useState("");

  const actions = useMemo(
    () => Array.from(new Set(list.map((e) => e.action))).sort(),
    [list]
  );

  const filtered = useMemo(() => {
    return list.filter((e) => {
      const search = q.toLowerCase();

      const matchesQ =
        !search ||
        e.user.toLowerCase().includes(search) ||
        e.entity.toLowerCase().includes(search) ||
        e.entityId.toLowerCase().includes(search);

      const matchesAction =
        !actionFilter || e.action === actionFilter;

      return matchesQ && matchesAction;
    });
  }, [list, q, actionFilter]);

  return (
    <div className="space-y-4">
      {/* Kichwa */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <FiActivity className="text-brand-600" size={22} />

          <h1 className="page-title mb-0">
            Kumbukumbu za Ukaguzi
          </h1>

          <span className="text-xs text-slate-400 font-medium">
            ({filtered.length} / {list.length})
          </span>
        </div>
      </div>

      {/* Utafutaji na kichujio */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col sm:flex-row gap-2">
        <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition">
          <FiSearch className="text-slate-400" />

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tafuta mtumiaji, aina ya taarifa au ID..."
            className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
          />
        </div>

        <select
          className="input sm:max-w-[180px]"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
        >
          <option value="">Vitendo vyote</option>

          {actions.map((a) => (
            <option key={a} value={a}>
              {actionLabel[a] ?? a}
            </option>
          ))}
        </select>
      </div>

      {/* Orodha ya kumbukumbu */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-400">
          <FiInbox
            size={40}
            className="mx-auto mb-2 text-slate-300"
          />

          <p className="text-sm">
            Hakuna kumbukumbu za ukaguzi zilizopatikana.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-50 text-left">
              <tr>
                <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">
                  <span className="flex items-center gap-1">
                    <FiClock size={12} />
                    Tarehe na Wakati
                  </span>
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">
                  <span className="flex items-center gap-1">
                    <FiUser size={12} />
                    Mtumiaji
                  </span>
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">
                  Kitendo
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">
                  Aina ya Taarifa
                </th>

                <th className="p-3 font-semibold text-brand-800 text-xs uppercase tracking-wide">
                  Kitambulisho
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filtered.map((e) => (
                <tr
                  key={e.id}
                  className="hover:bg-brand-50/50 transition-colors"
                >
                  <td className="p-3 text-slate-600 whitespace-nowrap">
                    {new Date(e.at).toLocaleString("sw-TZ")}
                  </td>

                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold">
                        {e.user.slice(0, 2).toUpperCase()}
                      </div>

                      <span className="font-medium text-slate-800">
                        {e.user}
                      </span>
                    </div>
                  </td>

                  <td className="p-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold ${
                        actionColor[e.action] ??
                        "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      {actionIcon[e.action] ?? (
                        <FiActivity size={12} />
                      )}

                      {actionLabel[e.action] ?? e.action}
                    </span>
                  </td>

                  <td className="p-3 text-slate-700 capitalize">
                    {e.entity}
                  </td>

                  <td className="p-3 text-slate-400 text-xs font-mono truncate max-w-[120px]">
                    {e.entityId}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}