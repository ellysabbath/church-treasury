import { useEffect, useMemo, useState } from "react";
import {
  FiPlus, FiEdit, FiTrash2, FiX, FiSave, FiUsers, FiSearch,
  FiGrid, FiCheckCircle, FiXCircle, FiEye, FiBriefcase,
  FiRefreshCw, FiLoader, FiAlertCircle, FiInfo,
} from "react-icons/fi";
import { api } from "../../lib/api";

// ============================================================
// TYPES
// ============================================================
type DepartmentStatus = "ACTIVE" | "INACTIVE";

type Department = {
  id: string;
  name: string;
  description: string;
  is_auto_sadaka: boolean;
  sort_order: number;
};

type DepartmentForm = {
  name: string;
  description: string;
};

const emptyForm = (): DepartmentForm => ({
  name: "",
  description: "",
});

// ============================================================
// MAIN
// ============================================================
export default function DepartmentManagement() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [form, setForm] = useState<DepartmentForm>(emptyForm);
  const [editing, setEditing] = useState<Department | null>(null);
  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState<Department | null>(null);
  const [deleting, setDeleting] = useState<Department | null>(null);

  const [search, setSearch] = useState("");

  // ============================================================
  // LOAD
  // ============================================================
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setErr("");
    setWarnings([]);

    try {
      const { data } = await api.get("/departments/");
      const list = Array.isArray(data) ? data : data?.results || [];
      setDepartments(list);
    } catch (e: any) {
      if ([401, 403, 404].includes(e?.response?.status)) {
        setDepartments([]);
        setWarnings(["Departments hazikupatikana (auth)."]);
      } else {
        setErr(
          e?.response?.data?.detail ||
            "Imeshindwa kupakia idara. Angalia muunganisho."
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================================================
  // SEARCH
  // ============================================================
  const filteredDepartments = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return departments;
    return departments.filter(
      (d) =>
        d.name.toLowerCase().includes(query) ||
        d.description.toLowerCase().includes(query) ||
        d.id.toLowerCase().includes(query)
    );
  }, [departments, search]);

  // ============================================================
  // STATS
  // ============================================================
  const totalDepartments = departments.length;
  const autoDepartments = departments.filter((d) => d.is_auto_sadaka).length;
  const manualDepartments = totalDepartments - autoDepartments;

  // ============================================================
  // FORM
  // ============================================================
  const openAddForm = () => {
    setEditing(null);
    setForm(emptyForm());
    setErr("");
    setOpen(true);
  };

  const openEditForm = (d: Department) => {
    setEditing(d);
    setForm({
      name: d.name,
      description: d.description || "",
    });
    setErr("");
    setOpen(true);
  };

  const updateField = <K extends keyof DepartmentForm>(
    key: K,
    value: DepartmentForm[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const saveDepartment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr("");

    const name = form.name.trim();
    if (!name) {
      setErr("Tafadhali weka jina la idara.");
      return;
    }

    const payload = {
      name,
      description: form.description.trim(),
      is_auto_sadaka: false,
      sort_order: editing?.sort_order ?? departments.length + 1,
    };

    try {
      if (editing) {
        await api.put(`/departments/${editing.id}/`, payload);
      } else {
        await api.post("/departments/", {
          ...payload,
          id: name.toLowerCase().replace(/\s+/g, "_").slice(0, 30),
        });
      }
      setOpen(false);
      setEditing(null);
      setForm(emptyForm());
      await load(true);
    } catch (e: any) {
      const detail =
        e?.response?.data?.detail ||
        JSON.stringify(e?.response?.data) ||
        "Imeshindwa kuhifadhi idara.";
      setErr(detail);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await api.delete(`/departments/${deleting.id}/`);
      setDeleting(null);
      await load(true);
    } catch (e: any) {
      setErr(e?.response?.data?.detail || "Imeshindwa kufuta idara.");
    }
  };

  const closeForm = () => {
    setOpen(false);
    setEditing(null);
    setForm(emptyForm());
    setErr("");
  };

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiGrid size={23} />
          </div>
          <div>
            <h1 className="page-title mb-0">Idara za Kanisa</h1>
            <p className="text-sm text-slate-500 mt-1">
              {departments.length} idara kwenye mfumo
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5"
          >
            <FiRefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={openAddForm}
            className="btn-primary inline-flex items-center justify-center gap-2"
          >
            <FiPlus size={17} /> Ongeza Idara
          </button>
        </div>
      </div>

      {/* WARNINGS */}
      {warnings.length > 0 && (
        <div className="flex items-start gap-2 bg-amber-50 text-amber-800 text-sm px-3 py-2 rounded-lg border border-amber-200">
          <FiInfo size={16} className="mt-0.5 shrink-0" />
          <div>
            <div className="font-semibold">Baadhi ya data haikupatikana:</div>
            <ul className="list-disc list-inside mt-1 text-xs">
              {warnings.map((w, i) => <li key={i}>{w}</li>)}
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

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase text-slate-500">Idara Zote</p>
            <FiBriefcase className="text-brand-600" size={20} />
          </div>
          <p className="text-2xl font-bold text-slate-800 mt-2">{totalDepartments}</p>
          <p className="text-xs text-slate-500 mt-1">Idara zilizosajiliwa</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase text-slate-500">Auto Sadaka</p>
            <FiCheckCircle className="text-emerald-600" size={20} />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">{autoDepartments}</p>
          <p className="text-xs text-slate-500 mt-1">Zinazohesabiwa kiotomatiki</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase text-slate-500">Idara za Mikono</p>
            <FiXCircle className="text-slate-600" size={20} />
          </div>
          <p className="text-2xl font-bold text-slate-700 mt-2">{manualDepartments}</p>
          <p className="text-xs text-slate-500 mt-1">Zinazoingizwa kwa mkono</p>
        </div>
      </div>

      {/* SEARCH */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <label className="text-xs font-semibold text-slate-600">Tafuta Idara</label>
        <div className="relative mt-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tafuta kwa jina au maelezo..."
            className="input pl-10"
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">Orodha ya Idara</h2>
          <p className="text-xs text-slate-500 mt-1">
            Jumla ya idara zinazoonekana: {filteredDepartments.length}
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-400">
            <FiLoader className="animate-spin mx-auto mb-2" size={24} />
            Inapakia idara...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead className="bg-brand-50 text-left">
                <tr>
                  <th className="p-3 text-xs uppercase font-semibold text-brand-800">Na.</th>
                  <th className="p-3 text-xs uppercase font-semibold text-brand-800">ID</th>
                  <th className="p-3 text-xs uppercase font-semibold text-brand-800">Jina la Idara</th>
                  <th className="p-3 text-xs uppercase font-semibold text-brand-800">Maelezo</th>
                  <th className="p-3 text-xs uppercase font-semibold text-brand-800 text-center">Auto</th>
                  <th className="p-3 text-xs uppercase font-semibold text-brand-800 text-center">Vitendo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDepartments.map((d, index) => (
                  <tr key={d.id} className="hover:bg-brand-50/50 transition-colors">
                    <td className="p-3 text-slate-500">{index + 1}</td>
                    <td className="p-3">
                      <span className="px-2 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold font-mono">
                        {d.id}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-slate-800">{d.name}</td>
                    <td className="p-3 text-slate-600 max-w-xs truncate">
                      {d.description || "—"}
                    </td>
                    <td className="p-3 text-center">
                      {d.is_auto_sadaka ? (
                        <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                          Auto
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          title="Angalia"
                          onClick={() => setViewing(d)}
                          className="p-2 rounded-lg text-brand-700 hover:bg-brand-50"
                        >
                          <FiEye size={16} />
                        </button>
                        <button
                          type="button"
                          title="Hariri"
                          onClick={() => openEditForm(d)}
                          className="p-2 rounded-lg text-amber-700 hover:bg-amber-50"
                        >
                          <FiEdit size={16} />
                        </button>
                        <button
                          type="button"
                          title="Futa"
                          onClick={() => setDeleting(d)}
                          className="p-2 rounded-lg text-red-700 hover:bg-red-50"
                          disabled={d.is_auto_sadaka}
                        >
                          <FiTrash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredDepartments.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-slate-500">
                      <FiUsers size={30} className="mx-auto mb-3 text-slate-300" />
                      <p className="font-semibold">Hakuna idara zilizopatikana.</p>
                      <p className="text-xs mt-1">Ongeza idara mpya au badilisha utafutaji.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD / EDIT MODAL */}
      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
              <h2 className="font-bold text-slate-800">
                {editing ? "Hariri Idara" : "Ongeza Idara Mpya"}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={saveDepartment}>
              <div className="p-5 grid grid-cols-1 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-600">Jina la Idara *</span>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="Mfano: Idara ya Vijana"
                    className="input mt-1"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-600">Maelezo</span>
                  <textarea
                    value={form.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    rows={3}
                    placeholder="Eleza majukumu ya idara hii..."
                    className="input mt-1 resize-y"
                  />
                </label>
              </div>

              {err && (
                <div className="mx-5 mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  {err}
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 px-5 py-4 border-t border-slate-100">
                <button type="button" onClick={closeForm} className="btn">Ghairi</button>
                <button type="submit" className="btn-primary inline-flex items-center justify-center gap-2">
                  <FiSave size={16} /> {editing ? "Hifadhi" : "Hifadhi Idara"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW MODAL */}
      {viewing && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setViewing(null)}
        >
          <div
            className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-brand-700 text-white p-5 flex justify-between items-start">
              <div>
                <h2 className="text-lg font-bold">Taarifa za Idara</h2>
                <p className="text-sm text-white/80 mt-1">{viewing.name}</p>
              </div>
              <button onClick={() => setViewing(null)} className="p-2 rounded-lg hover:bg-white/20">
                <FiX size={20} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500">ID</p>
                  <p className="font-semibold text-slate-800 font-mono text-xs">{viewing.id}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Auto Sadaka</p>
                  <p className="font-semibold text-slate-800">
                    {viewing.is_auto_sadaka ? "Ndiyo" : "Hapana"}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500 mb-1">Maelezo</p>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">
                  {viewing.description || "Hakuna maelezo."}
                </p>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end gap-2">
              <button
                onClick={() => {
                  const d = viewing;
                  setViewing(null);
                  openEditForm(d);
                }}
                className="btn-primary inline-flex items-center gap-2"
              >
                <FiEdit size={15} /> Hariri
              </button>
              <button onClick={() => setViewing(null)} className="btn">Funga</button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {deleting && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-700 flex items-center justify-center mb-4">
              <FiTrash2 size={22} />
            </div>
            <h2 className="font-bold text-lg text-slate-800">Futa Idara?</h2>
            <p className="text-sm text-slate-600 mt-2">
              Una uhakika unataka kufuta idara ya <strong>{deleting.name}</strong>?
            </p>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setDeleting(null)} className="btn">Ghairi</button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 font-semibold text-sm"
              >
                Ndiyo, Futa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}