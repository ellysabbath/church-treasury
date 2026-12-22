// ============================================================
// src/pages/EntriesList.tsx
// ============================================================
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiPlus,
  FiRefreshCw,
  FiLoader,
  FiAlertCircle,
  FiInfo,
  FiInbox,
  FiCalendar,
  FiEdit2,
  FiTrash2,
  FiEye,
  FiFilter,
} from "react-icons/fi";

import { api } from "../../lib/api";
import { useAuth } from "../../lib/AuthContext";
import { isMchungaji, getChurchFilterParams } from "../../lib/aut";
import { money } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Church = {
  id: string;
  name: string;
  code: string;
};

type Entry = {
  id: string;
  church: string;
  church_name?: string;
  date?: string;
  sabbath_number?: number;
  month: string;
  tithe: string | number;
  sadaka_58_sec: string | number;
  camps_sec: string | number;
  sadaka_42_local: string | number;
  majengo_local: string | number;
  camps_local: string | number;
  total?: string | number;
};

function toNumber(v: unknown): number {
  if (v === null || v === undefined || v === "") return 0;
  const n = typeof v === "number" ? v : Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function extractList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (
    typeof data === "object" &&
    data !== null &&
    "results" in data &&
    Array.isArray((data as any).results)
  ) {
    return (data as any).results as T[];
  }
  return [];
}

// ============================================================
// MAIN
// ============================================================
export default function EntriesList() {
  const { user, loading: authLoading } = useAuth();
  const mchungaji = isMchungaji(user);

  const [churches, setChurches] = useState<Church[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [churchId, setChurchId] = useState<string>("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [monthFilter, setMonthFilter] = useState<string>("");

  // ============================================================
  // LOAD
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");
    setWarnings([]);

    try {
      const churchParams = getChurchFilterParams(user);
      const cRes = await api.get("/churches/", { params: churchParams });
      const cs = extractList<Church>(cRes.data);
      setChurches(cs);

      // AUTO church ID
      let cid = churchId;
      if (cs.length > 0) {
        if (mchungaji) {
          const exists = cs.find((c) => c.id === churchId);
          if (!exists) {
            cid = cs[0].id;
            setChurchId(cid);
          }
        } else {
          const own = cs.find((c) => c.id === user?.church);
          cid = own?.id ?? cs[0].id;
          setChurchId(cid);
        }
      }

      // Entries kwa kanisa hilo
      if (cid) {
        const eRes = await api.get("/entries/", { params: { church: cid } });
        setEntries(extractList<Entry>(eRes.data));
      } else {
        setEntries([]);
      }
    } catch (e: any) {
      console.error("[EntriesList] load error:", e);
      setErr(e?.response?.data?.detail || "Imeshindwa kupakia maingizo.");
      setWarnings(["Baadhi ya data haikupatikana."]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (authLoading || !user) return;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id]);

  // ============================================================
  // FILTER
  // ============================================================
  const months = useMemo(
    () =>
      Array.from(new Set(entries.map((e) => e.month)))
        .sort()
        .reverse(),
    [entries]
  );

  const filtered = useMemo(
    () =>
      entries.filter((e) => (!monthFilter || e.month === monthFilter)),
    [entries, monthFilter]
  );

  const totalAmount = useMemo(
    () =>
      filtered.reduce(
        (s, e) =>
          s +
          toNumber(e.tithe) +
          toNumber(e.sadaka_58_sec) +
          toNumber(e.camps_sec) +
          toNumber(e.sadaka_42_local) +
          toNumber(e.majengo_local) +
          toNumber(e.camps_local),
        0
      ),
    [filtered]
  );

  // ============================================================
  // DELETE
  // ============================================================
  const remove = async (id: string) => {
    if (!confirm("Una uhakika unataka kufuta ingizo hili?")) return;
    try {
      await api.delete(`/entries/${id}/`);
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch (e: any) {
      alert(e?.response?.data?.detail || "Imeshindwa kufuta ingizo.");
    }
  };

  // ============================================================
  // LOADING
  // ============================================================
  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia maingizo...
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="page-title">Maingizo ya Sabato</h1>
          <p className="text-sm text-slate-500">
            {churches.find((c) => c.id === churchId)?.name || "Kanisa"} ·{" "}
            {filtered.length} rekodi
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs"
          >
            <FiRefreshCw
              size={14}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
          <Link
            to="/entries/new"
            className="btn-primary inline-flex items-center gap-1.5"
          >
            <FiPlus size={16} /> Ingizo Jipya
          </Link>
        </div>
      </div>

      {/* WARNINGS */}
      {warnings.length > 0 && (
        <div className="flex items-start gap-2 bg-amber-50 text-amber-800 text-sm px-3 py-2 rounded-lg border border-amber-200">
          <FiInfo size={16} className="mt-0.5 shrink-0" />
          <div>
            <div className="font-semibold">Baadhi ya data haikupatikana:</div>
            <ul className="list-disc list-inside mt-1 text-xs">
              {warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* ERROR */}
      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* FILTER */}
      <div className="card flex flex-col md:flex-row gap-3 md:items-center">
        <div className="flex items-center gap-2">
          <FiCalendar className="text-slate-400" size={16} />
          <select
            className="input md:max-w-[160px]"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
          >
            <option value="">Miezi yote</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div className="md:ml-auto flex items-center gap-2 text-sm">
          <FiFilter className="text-slate-400" size={14} />
          <span className="text-slate-500">{filtered.length} rekodi</span>
          <span className="text-slate-400">/</span>
          <span className="font-semibold text-slate-800">
            {money(totalAmount)}
          </span>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-left">
            <tr>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                Mwezi
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase">
                Sabato
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                Zaka
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                58% SEC
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                42% Local
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-right">
                Jumla
              </th>
              <th className="p-3 font-semibold text-brand-800 text-xs uppercase text-center">
                Vitendo
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {filtered.map((e) => {
              const total =
                toNumber(e.tithe) +
                toNumber(e.sadaka_58_sec) +
                toNumber(e.camps_sec) +
                toNumber(e.sadaka_42_local) +
                toNumber(e.majengo_local) +
                toNumber(e.camps_local);

              return (
                <tr key={e.id} className="hover:bg-brand-50/50">
                  <td className="p-3 font-medium">{e.month}</td>
                  <td className="p-3">
                    {e.sabbath_number ?? "—"}
                    {e.date && (
                      <span className="text-xs text-slate-400 ml-1">
                        ({e.date})
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-right">{money(toNumber(e.tithe))}</td>
                  <td className="p-3 text-right">
                    {money(toNumber(e.sadaka_58_sec))}
                  </td>
                  <td className="p-3 text-right">
                    {money(toNumber(e.sadaka_42_local))}
                  </td>
                  <td className="p-3 text-right font-semibold">
                    {money(total)}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-center gap-1">
                      <Link
                        to={`/entries/${e.id}`}
                        title="Angalia"
                        className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-brand-50 hover:text-brand-700"
                      >
                        <FiEye size={14} />
                      </Link>
                      <Link
                        to={`/entries/${e.id}/edit`}
                        title="Hariri"
                        className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-brand-50 hover:text-brand-700"
                      >
                        <FiEdit2 size={14} />
                      </Link>
                      <button
                        type="button"
                        title="Futa"
                        onClick={() => remove(e.id)}
                        className="p-1.5 rounded-md border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}

            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="p-10 text-center text-slate-400">
                  <FiInbox size={36} className="mx-auto mb-2 text-slate-300" />
                  Hakuna maingizo kwa vichujio hivi.
                </td>
              </tr>
            )}
          </tbody>

          {filtered.length > 0 && (
            <tfoot className="bg-slate-50 border-t-2 border-slate-200">
              <tr>
                <td colSpan={5} className="p-3 font-bold text-slate-800">
                  JUMLA
                </td>
                <td className="p-3 text-right font-bold text-brand-700">
                  {money(totalAmount)}
                </td>
                <td></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}