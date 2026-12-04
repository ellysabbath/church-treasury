
import { useEffect, useMemo, useState } from "react";
import {
  FiPlus,
  FiEdit,
  FiTrash2,
  FiX,
  FiSave,
  FiUsers,
  FiSearch,
  FiGrid,
  FiCheckCircle,
  FiXCircle,
  FiEye,
  FiBriefcase,
} from "react-icons/fi";

import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";

// ============================================================
// TYPES
// ============================================================

type DepartmentStatus = "ACTIVE" | "INACTIVE";

type Department = {
  id: string;
  churchId: string;
  name: string;
  code: string;
  description: string;
  leader: string;
  phone: string;
  status: DepartmentStatus;
  createdAt: string;
  updatedAt: string;
};

type DepartmentForm = {
  name: string;
  code: string;
  description: string;
  leader: string;
  phone: string;
  status: DepartmentStatus;
};

const emptyForm = (): DepartmentForm => ({
  name: "",
  code: "",
  description: "",
  leader: "",
  phone: "",
  status: "ACTIVE",
});

const makeId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `dept-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

// ============================================================
// MAIN PAGE
// ============================================================

export default function DepartmentManagement() {
  const [church] = useActiveChurch();

  // Store all departments, then filter by active church.
  const [allDepartments, setAllDepartments] = useStore<Department[]>(
    "departments",
    []
  );

  const [form, setForm] = useState<DepartmentForm>(emptyForm);
  const [editing, setEditing] = useState<Department | null>(null);

  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState<Department | null>(null);
  const [deleting, setDeleting] = useState<Department | null>(null);

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<
    "ALL" | DepartmentStatus
  >("ALL");

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // ============================================================
  // FILTER BY ACTIVE CHURCH
  // ============================================================

  const departments = useMemo(
    () =>
      allDepartments.filter(
        (department) => department.churchId === church.id
      ),
    [allDepartments, church.id]
  );

  // Reset open forms when changing church.
  useEffect(() => {
    setForm(emptyForm());
    setEditing(null);
    setOpen(false);
    setViewing(null);
    setDeleting(null);
    setError("");
    setNotice("");
  }, [church.id]);

  // ============================================================
  // SEARCH AND FILTER
  // ============================================================

  const filteredDepartments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return departments.filter((department) => {
      const matchesStatus =
        filterStatus === "ALL" ||
        department.status === filterStatus;

      const matchesSearch =
        !query ||
        department.name.toLowerCase().includes(query) ||
        department.code.toLowerCase().includes(query) ||
        department.leader.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [departments, search, filterStatus]);

  // ============================================================
  // STATISTICS
  // ============================================================

  const totalDepartments = departments.length;

  const activeDepartments = departments.filter(
    (department) => department.status === "ACTIVE"
  ).length;

  const inactiveDepartments = departments.filter(
    (department) => department.status === "INACTIVE"
  ).length;

  // ============================================================
  // OPEN ADD FORM
  // ============================================================

  const openAddForm = () => {
    setEditing(null);
    setForm(emptyForm());
    setError("");
    setNotice("");
    setOpen(true);
  };

  // ============================================================
  // OPEN EDIT FORM
  // ============================================================

  const openEditForm = (department: Department) => {
    setEditing(department);

    setForm({
      name: department.name,
      code: department.code,
      description: department.description,
      leader: department.leader,
      phone: department.phone,
      status: department.status,
    });

    setError("");
    setNotice("");
    setOpen(true);
  };

  // ============================================================
  // FORM FIELD HANDLER
  // ============================================================

  const updateField = <K extends keyof DepartmentForm>(
    key: K,
    value: DepartmentForm[K]
  ) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  // ============================================================
  // SAVE DEPARTMENT
  // ============================================================

  const saveDepartment = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setNotice("");

    const name = form.name.trim();
    const code = form.code.trim().toUpperCase();

    if (!name) {
      setError("Tafadhali weka jina la idara.");
      return;
    }

    if (!code) {
      setError("Tafadhali weka code ya idara.");
      return;
    }

    // Prevent duplicate department names or codes
    // within the same church.
    const duplicate = departments.find((department) => {
      if (editing && department.id === editing.id) {
        return false;
      }

      return (
        department.name.toLowerCase() === name.toLowerCase() ||
        department.code.toLowerCase() === code.toLowerCase()
      );
    });

    if (duplicate) {
      setError(
        "Idara yenye jina au code hiyo tayari ipo kwenye kanisa hili."
      );
      return;
    }

    const now = new Date().toISOString();

    if (editing) {
      const updatedDepartment: Department = {
        ...editing,
        ...form,
        name,
        code,
        updatedAt: now,
      };

      setAllDepartments((previous) =>
        previous.map((department) =>
          department.id === editing.id
            ? updatedDepartment
            : department
        )
      );

      setNotice("Taarifa za idara zimehaririwa kikamilifu.");
    } else {
      const newDepartment: Department = {
        id: makeId(),
        churchId: church.id,
        name,
        code,
        description: form.description.trim(),
        leader: form.leader.trim(),
        phone: form.phone.trim(),
        status: form.status,
        createdAt: now,
        updatedAt: now,
      };

      setAllDepartments((previous) => [
        ...previous,
        newDepartment,
      ]);

      setNotice("Idara mpya imeongezwa kikamilifu.");
    }

    setOpen(false);
    setEditing(null);
    setForm(emptyForm());
    setError("");
  };

  // ============================================================
  // DELETE DEPARTMENT
  // ============================================================

  const confirmDelete = () => {
    if (!deleting) return;

    setAllDepartments((previous) =>
      previous.filter(
        (department) => department.id !== deleting.id
      )
    );

    if (viewing?.id === deleting.id) {
      setViewing(null);
    }

    setNotice(`Idara "${deleting.name}" imefutwa.`);
    setDeleting(null);
  };

  // ============================================================
  // CLOSE FORM
  // ============================================================

  const closeForm = () => {
    setOpen(false);
    setEditing(null);
    setForm(emptyForm());
    setError("");
  };

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="space-y-5">

      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

        <div className="flex items-center gap-3">

          <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <FiGrid size={23} />
          </div>

          <div>
            <h1 className="page-title mb-0">
              Idara za Kanisa
            </h1>

            <p className="text-sm text-slate-500 mt-1">
              {church.name}
            </p>
          </div>

        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="btn-primary inline-flex items-center justify-center gap-2"
        >
          <FiPlus size={17} />
          Ongeza Idara
        </button>

      </div>

      {/* NOTIFICATION */}
      {notice && (
        <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          <div className="flex items-center gap-2">
            <FiCheckCircle size={17} />
            {notice}
          </div>

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Funga taarifa"
          >
            <FiX size={17} />
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Idara Zote
            </p>

            <FiBriefcase className="text-brand-600" size={20} />
          </div>

          <p className="text-2xl font-bold text-slate-800 mt-2">
            {totalDepartments}
          </p>

          <p className="text-xs text-slate-500 mt-1">
            Idara zilizosajiliwa
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Idara Hai
            </p>

            <FiCheckCircle className="text-emerald-600" size={20} />
          </div>

          <p className="text-2xl font-bold text-emerald-700 mt-2">
            {activeDepartments}
          </p>

          <p className="text-xs text-slate-500 mt-1">
            Idara zinazofanya kazi
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Idara Zisizo Hai
            </p>

            <FiXCircle className="text-red-600" size={20} />
          </div>

          <p className="text-2xl font-bold text-red-700 mt-2">
            {inactiveDepartments}
          </p>

          <p className="text-xs text-slate-500 mt-1">
            Idara zilizosimamishwa
          </p>
        </div>

      </div>

      {/* SEARCH AND FILTER */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-slate-600">
              Tafuta Idara
            </label>

            <div className="relative mt-1">
              <FiSearch
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={17}
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Tafuta kwa jina, code au kiongozi..."
                className="input pl-10"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">
              Chuja kwa Hali
            </label>

            <select
              value={filterStatus}
              onChange={(event) =>
                setFilterStatus(
                  event.target.value as
                    | "ALL"
                    | DepartmentStatus
                )
              }
              className="input mt-1"
            >
              <option value="ALL">Idara zote</option>
              <option value="ACTIVE">Hai</option>
              <option value="INACTIVE">Isiyo hai</option>
            </select>
          </div>

        </div>

      </div>

      {/* DEPARTMENT TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">

        <div className="p-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">
            Orodha ya Idara za {church.name}
          </h2>

          <p className="text-xs text-slate-500 mt-1">
            Jumla ya idara zinazoonekana: {filteredDepartments.length}
          </p>
        </div>

        <div className="overflow-x-auto">

          <table className="w-full text-sm min-w-[850px]">

            <thead className="bg-brand-50 text-left">
              <tr>

                <th className="p-3 text-xs uppercase font-semibold text-brand-800">
                  Na.
                </th>

                <th className="p-3 text-xs uppercase font-semibold text-brand-800">
                  Code
                </th>

                <th className="p-3 text-xs uppercase font-semibold text-brand-800">
                  Jina la Idara
                </th>

                <th className="p-3 text-xs uppercase font-semibold text-brand-800">
                  Kiongozi
                </th>

                <th className="p-3 text-xs uppercase font-semibold text-brand-800">
                  Simu
                </th>

                <th className="p-3 text-xs uppercase font-semibold text-brand-800">
                  Hali
                </th>

                <th className="p-3 text-xs uppercase font-semibold text-brand-800 text-center">
                  Vitendo
                </th>

              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {filteredDepartments.map((department, index) => (
                <tr
                  key={department.id}
                  className="hover:bg-brand-50/50 transition-colors"
                >

                  <td className="p-3 text-slate-500">
                    {index + 1}
                  </td>

                  <td className="p-3">
                    <span className="px-2 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold">
                      {department.code}
                    </span>
                  </td>

                  <td className="p-3 font-semibold text-slate-800">
                    {department.name}
                  </td>

                  <td className="p-3 text-slate-600">
                    {department.leader || "Haijawekwa"}
                  </td>

                  <td className="p-3 text-slate-600">
                    {department.phone || "—"}
                  </td>

                  <td className="p-3">
                    {department.status === "ACTIVE" ? (
                      <span className="inline-flex px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                        Hai
                      </span>
                    ) : (
                      <span className="inline-flex px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold">
                        Isiyo hai
                      </span>
                    )}
                  </td>

                  <td className="p-3">
                    <div className="flex items-center justify-center gap-1">

                      <button
                        type="button"
                        title="Angalia"
                        onClick={() => setViewing(department)}
                        className="p-2 rounded-lg text-brand-700 hover:bg-brand-50"
                      >
                        <FiEye size={16} />
                      </button>

                      <button
                        type="button"
                        title="Hariri"
                        onClick={() => openEditForm(department)}
                        className="p-2 rounded-lg text-amber-700 hover:bg-amber-50"
                      >
                        <FiEdit size={16} />
                      </button>

                      <button
                        type="button"
                        title="Futa"
                        onClick={() => setDeleting(department)}
                        className="p-2 rounded-lg text-red-700 hover:bg-red-50"
                      >
                        <FiTrash2 size={16} />
                      </button>

                    </div>
                  </td>

                </tr>
              ))}

              {filteredDepartments.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="p-10 text-center text-slate-500"
                  >
                    <FiUsers
                      size={30}
                      className="mx-auto mb-3 text-slate-300"
                    />

                    <p className="font-semibold">
                      Hakuna idara zilizopatikana.
                    </p>

                    <p className="text-xs mt-1">
                      Ongeza idara mpya au badilisha utafutaji.
                    </p>
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>
      </div>

      {/* ADD / EDIT MODAL */}
      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">

          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto">

            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">

              <div>
                <h2 className="font-bold text-slate-800">
                  {editing ? "Hariri Idara" : "Ongeza Idara Mpya"}
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  {church.name}
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
                aria-label="Funga"
              >
                <FiX size={20} />
              </button>

            </div>

            <form onSubmit={saveDepartment}>

              <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* DEPARTMENT NAME */}
                <label className="block">
                  <span className="text-xs font-semibold text-slate-600">
                    Jina la Idara *
                  </span>

                  <input
                    required
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    placeholder="Mfano: Idara ya Vijana"
                    className="input mt-1"
                  />
                </label>

                {/* DEPARTMENT CODE */}
                <label className="block">
                  <span className="text-xs font-semibold text-slate-600">
                    Code ya Idara *
                  </span>

                  <input
                    required
                    value={form.code}
                    onChange={(event) =>
                      updateField("code", event.target.value.toUpperCase())
                    }
                    placeholder="Mfano: VIJANA"
                    className="input mt-1"
                  />
                </label>

                {/* LEADER */}
                <label className="block">
                  <span className="text-xs font-semibold text-slate-600">
                    Jina la Kiongozi
                  </span>

                  <input
                    value={form.leader}
                    onChange={(event) =>
                      updateField("leader", event.target.value)
                    }
                    placeholder="Jina la mkuu wa idara"
                    className="input mt-1"
                  />
                </label>

                {/* PHONE */}
                <label className="block">
                  <span className="text-xs font-semibold text-slate-600">
                    Namba ya Simu
                  </span>

                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(event) =>
                      updateField("phone", event.target.value)
                    }
                    placeholder="07XXXXXXXX"
                    className="input mt-1"
                  />
                </label>

                {/* STATUS */}
                <label className="block">
                  <span className="text-xs font-semibold text-slate-600">
                    Hali ya Idara
                  </span>

                  <select
                    value={form.status}
                    onChange={(event) =>
                      updateField(
                        "status",
                        event.target.value as DepartmentStatus
                      )
                    }
                    className="input mt-1"
                  >
                    <option value="ACTIVE">Hai</option>
                    <option value="INACTIVE">Isiyo hai</option>
                  </select>
                </label>

                {/* DESCRIPTION */}
                <label className="block md:col-span-2">
                  <span className="text-xs font-semibold text-slate-600">
                    Maelezo ya Idara
                  </span>

                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                    rows={4}
                    placeholder="Eleza majukumu ya idara hii..."
                    className="input mt-1 resize-y"
                  />
                </label>

              </div>

              {/* ERROR */}
              {error && (
                <div className="mx-5 mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  {error}
                </div>
              )}

              {/* FORM FOOTER */}
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 px-5 py-4 border-t border-slate-100">

                <button
                  type="button"
                  onClick={closeForm}
                  className="btn"
                >
                  Ghairi
                </button>

                <button
                  type="submit"
                  className="btn-primary inline-flex items-center justify-center gap-2"
                >
                  <FiSave size={16} />
                  {editing ? "Hifadhi Mabadiliko" : "Hifadhi Idara"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

      {/* VIEW DEPARTMENT MODAL */}
      {viewing && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setViewing(null)}
        >

          <div
            className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="bg-brand-700 text-white p-5 flex justify-between items-start">

              <div>
                <h2 className="text-lg font-bold">
                  Taarifa za Idara
                </h2>

                <p className="text-sm text-white/80 mt-1">
                  {viewing.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setViewing(null)}
                className="p-2 rounded-lg hover:bg-white/20"
                aria-label="Funga"
              >
                <FiX size={20} />
              </button>

            </div>

            <div className="p-5 space-y-4">

              <div>
                <p className="text-xs text-slate-500">Kanisa</p>
                <p className="font-semibold text-slate-800">
                  {church.name}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">

                <div>
                  <p className="text-xs text-slate-500">Code</p>
                  <p className="font-semibold text-slate-800">
                    {viewing.code}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Hali</p>
                  <p className={`font-semibold ${
                    viewing.status === "ACTIVE"
                      ? "text-emerald-700"
                      : "text-red-700"
                  }`}>
                    {viewing.status === "ACTIVE" ? "Hai" : "Isiyo hai"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Kiongozi</p>
                  <p className="font-semibold text-slate-800">
                    {viewing.leader || "Haijawekwa"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Simu</p>
                  <p className="font-semibold text-slate-800">
                    {viewing.phone || "Haijawekwa"}
                  </p>
                </div>

              </div>

              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500 mb-1">
                  Maelezo
                </p>

                <p className="text-sm text-slate-700 whitespace-pre-wrap">
                  {viewing.description || "Hakuna maelezo yaliyowekwa."}
                </p>
              </div>

              <div className="text-xs text-slate-400 border-t border-slate-100 pt-3">
                Tarehe ya kuundwa:{" "}
                {new Date(viewing.createdAt).toLocaleDateString("sw-TZ")}
              </div>

            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end gap-2">

              <button
                type="button"
                onClick={() => {
                  const department = viewing;
                  setViewing(null);
                  openEditForm(department);
                }}
                className="btn-primary inline-flex items-center gap-2"
              >
                <FiEdit size={15} />
                Hariri
              </button>

              <button
                type="button"
                onClick={() => setViewing(null)}
                className="btn"
              >
                Funga
              </button>

            </div>

          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION */}
      {deleting && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4">

          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5">

            <div className="w-12 h-12 rounded-full bg-red-100 text-red-700 flex items-center justify-center mb-4">
              <FiTrash2 size={22} />
            </div>

            <h2 className="font-bold text-lg text-slate-800">
              Futa Idara?
            </h2>

            <p className="text-sm text-slate-600 mt-2">
              Una uhakika unataka kufuta idara ya{" "}
              <strong>{deleting.name}</strong>?
              Hatua hii itaondoa taarifa ya idara kwenye orodha.
            </p>

            <div className="flex justify-end gap-2 mt-5">

              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="btn"
              >
                Ghairi
              </button>

              <button
                type="button"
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
