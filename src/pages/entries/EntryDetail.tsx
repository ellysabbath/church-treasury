// ============================================================
// src/pages/entries/EntryDetail.tsx
// ============================================================
import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import type { ReactNode } from "react";
import html2pdf from "html2pdf.js";
import {
  FiArrowLeft,
  FiCheckCircle,
  FiClock,
  FiFileText,
  FiDollarSign,
  FiTrendingUp,
  FiGift,
  FiBriefcase,
  FiCheck,
  FiX,
  FiAlertCircle,
  FiUser,
  FiLoader,
  FiRefreshCw,
  FiDownload,
} from "react-icons/fi";
import { api } from "../../lib/api";
import { money, dateFmt } from "../../lib/format";

// ============================================================
// TYPES
// ============================================================
type Amount = string | number;

type Entry = {
  id: string;
  church: string;
  church_name?: string;
  date: string;
  sabbath_number: number;
  month: string;
  area: string;
  report_date: string | null;
  tithe: Amount;
  sadaka_58_sec: Amount;
  camps_sec: Amount;
  sadaka_42_local: Amount;
  majengo_local: Amount;
  camps_local: Amount;
  salio_pungufu_zidio: Amount;
  bank_name: string;
  deposited: boolean;
  receipt_no: string;
  entered_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  closed: boolean;
  mhazini_name: string;
  mzee_kanisa_name: string;
  mchungaji_mtaa_name: string;
  special_offerings: {
    id: string;
    name: string;
    bucket: "SEC" | "LOCAL";
    amount: Amount;
  }[];
  dept_incomes: {
    department: string;
    department_name?: string;
    amount: Amount;
  }[];
  sadaka_nyinginezo_sec: Amount;
  jumla_amana: Amount;
  jumla_kanisa: Amount;
  jumla_yote: Amount;
};

type Department = { id: string; name: string };

// ============================================================
// HELPERS
// ============================================================
function toNumber(value: Amount | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, "").trim());
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function formatMoney(value: Amount | null | undefined): string {
  return money(toNumber(value));
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: unknown }).response;
    if (typeof response === "object" && response !== null && "data" in response) {
      const data = (response as { data?: unknown }).data;
      if (
        typeof data === "object" &&
        data !== null &&
        "detail" in data &&
        typeof (data as { detail?: unknown }).detail === "string"
      ) {
        return (data as { detail: string }).detail;
      }
    }
  }
  return fallback;
}

function extractList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (
    typeof data === "object" &&
    data !== null &&
    "results" in data &&
    Array.isArray((data as { results?: unknown }).results)
  ) {
    return (data as { results: T[] }).results;
  }
  return [];
}

// ============================================================
// MAIN
// ============================================================
export default function EntryDetail() {
  const { id } = useParams<{ id: string }>();

  const [entry, setEntry] = useState<Entry | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [approving, setApproving] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);

  // ---------------- LOAD ----------------
  const load = async (silent = false) => {
    if (!id) {
      setEntry(null);
      setErr("Kitambulisho cha ingizo hakipo.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (silent) setRefreshing(true);
    else setLoading(true);

    setErr("");

    try {
      const [entryResult, departmentResult] = await Promise.allSettled([
        api.get(`/entries/${id}/`),
        api.get("/departments/"),
      ]);

      if (entryResult.status === "fulfilled") {
        setEntry(entryResult.value.data as Entry);
      } else {
        setEntry(null);
        setErr(
          getErrorMessage(
            entryResult.reason,
            "Ingizo halipo au imeshindwa kupakiwa."
          )
        );
      }

      if (departmentResult.status === "fulfilled") {
        setDepartments(extractList<Department>(departmentResult.value.data));
      }
    } catch (error: unknown) {
      setErr(getErrorMessage(error, "Imeshindwa kupakia taarifa za ingizo."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // ---------------- COMPUTED ----------------
  const secSpecials = useMemo(
    () => (entry?.special_offerings || []).filter((s) => s.bucket === "SEC"),
    [entry]
  );
  const localSpecials = useMemo(
    () => (entry?.special_offerings || []).filter((s) => s.bucket === "LOCAL"),
    [entry]
  );

  const jumlaAmana = useMemo(() => {
    if (!entry) return 0;
    const secSpecialsTotal = secSpecials.reduce(
      (s, x) => s + toNumber(x.amount),
      0
    );
    return (
      toNumber(entry.tithe) +
      toNumber(entry.sadaka_58_sec) +
      toNumber(entry.camps_sec) +
      secSpecialsTotal
    );
  }, [entry, secSpecials]);

  const jumlaKanisa = useMemo(() => {
    if (!entry) return 0;
    const localSpecialsTotal = localSpecials.reduce(
      (s, x) => s + toNumber(x.amount),
      0
    );
    const deptTotal = (entry.dept_incomes || []).reduce(
      (s, x) => s + toNumber(x.amount),
      0
    );
    return (
      toNumber(entry.sadaka_42_local) +
      toNumber(entry.majengo_local) +
      toNumber(entry.camps_local) +
      localSpecialsTotal +
      deptTotal
    );
  }, [entry, localSpecials]);

  const jumlaYote = jumlaAmana + jumlaKanisa;

  // ---------------- DEPT NAME ----------------
  const getDeptName = (deptId: string, fallback?: string): string => {
    return (
      departments.find((d) => d.id === deptId)?.name || fallback || deptId
    );
  };

  // ---------------- APPROVE ----------------
  const approve = async () => {
    if (!entry) return;
    setApproving(true);
    setErr("");
    try {
      await api.post(`/entries/${entry.id}/approve/`);
      setConfirming(false);
      await load(true);
    } catch (error: unknown) {
      setErr(getErrorMessage(error, "Imeshindwa kuidhinisha ingizo."));
    } finally {
      setApproving(false);
    }
  };

  // ---------------- PDF ----------------
  const generatePDF = async () => {
    if (!entry) return;
    const el = document.getElementById(`entry-pdf-${entry.id}`);
    if (!el) {
      alert("Imeshindikana kupata taarifa za PDF.");
      return;
    }
    setPdfBusy(true);
    try {
      const options: Record<string, unknown> = {
        margin: 10,
        filename: `taarifa-mhazini-${entry.receipt_no || entry.id}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      };
      await html2pdf()
        .set(options as never)
        .from(el)
        .save();
    } catch (e) {
      console.error(e);
      alert("Imeshindikana kutengeneza PDF.");
    } finally {
      setPdfBusy(false);
    }
  };

  // ---------------- LOADING ----------------
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        Inapakia ingizo...
      </div>
    );
  }

  // ---------------- NOT FOUND ----------------
  if (!entry) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center text-slate-400">
        <FiAlertCircle size={40} className="mx-auto mb-2 text-slate-300" />
        <p className="text-sm">{err || "Ingizo hili halipo."}</p>
        <Link to="/entries" className="btn mt-4 inline-block">
          Rudi kwenye orodha
        </Link>
      </div>
    );
  }

  // ---------------- RENDER ----------------
  return (
    <div className="space-y-4">
      {/* BREADCRUMB */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link
          to="/entries"
          className="inline-flex items-center gap-1 hover:text-brand-600"
        >
          <FiArrowLeft size={14} /> Sabbath Entries
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-700 font-medium">
          {dateFmt(entry.date)}
        </span>
      </div>

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <FiFileText className="text-brand-600" size={22} />
          <div>
            <h1 className="page-title mb-0">
              Ingizo la {dateFmt(entry.date)}
            </h1>
            <p className="text-xs text-slate-500">
              Sabato ya {entry.sabbath_number} - Risiti{" "}
              {entry.receipt_no || "Hakuna"} - MTAK{" "}
              {entry.area || "Hakuna"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {entry.closed ? (
            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium px-2.5 py-1 rounded-lg">
              <FiCheckCircle size={14} /> Imefungwa
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 text-xs font-medium px-2.5 py-1 rounded-lg">
              <FiClock size={14} /> Wazi
            </span>
          )}

          <button
            type="button"
            onClick={() => void load(true)}
            disabled={refreshing}
            className="btn inline-flex items-center gap-1.5 text-xs disabled:opacity-50"
          >
            <FiRefreshCw
              size={14}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={generatePDF}
            disabled={pdfBusy}
            className="btn-primary inline-flex items-center gap-1.5 text-xs disabled:opacity-50"
          >
            {pdfBusy ? (
              <>
                <FiLoader className="animate-spin" size={14} /> Inatengeneza...
              </>
            ) : (
              <>
                <FiDownload size={14} /> PDF
              </>
            )}
          </button>
        </div>
      </div>

      {/* ERROR */}
      {err && (
        <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
          <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* GRAND TOTALS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white rounded-xl shadow-sm p-5">
          <div className="text-sm opacity-90 flex items-center gap-1.5">
            <FiTrendingUp size={16} /> A: Pesa ya Amana (Jimbo)
          </div>
          <div className="text-2xl font-bold mt-1">{money(jumlaAmana)}</div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="text-sm text-slate-500 flex items-center gap-1.5">
            <FiBriefcase size={16} /> B: Pesa ya Kanisa
          </div>
          <div className="text-2xl font-bold mt-1 text-emerald-700">
            {money(jumlaKanisa)}
          </div>
        </div>

        <div className="bg-emerald-600 text-white rounded-xl shadow-sm p-5">
          <div className="text-sm opacity-90 flex items-center gap-1.5">
            <FiDollarSign size={16} /> C: Jumla Kuu (A + B)
          </div>
          <div className="text-2xl font-bold mt-1">{money(jumlaYote)}</div>
        </div>
      </div>

      {/* A: AMANA */}
      <Section
        title="A: Pesa ya Amana (Jimbo)"
        icon={<FiTrendingUp size={16} />}
      >
        <Row
          icon={<FiDollarSign size={14} />}
          label="Zaka (100%)"
          value={formatMoney(entry.tithe)}
        />
        <Row
          icon={<FiTrendingUp size={14} />}
          label="58% Sadaka (SEC)"
          value={formatMoney(entry.sadaka_58_sec)}
        />
        <Row
          icon={<FiGift size={14} />}
          label="Sadaka ya Makambi (SEC)"
          value={formatMoney(entry.camps_sec)}
        />
        {secSpecials.map((s, i) => (
          <Row
            key={s.id || i}
            icon={<FiGift size={14} />}
            label={s.name || "Sadaka Nyinginezo (SEC)"}
            value={formatMoney(s.amount)}
          />
        ))}
        <div className="flex justify-between items-center px-4 py-3 bg-brand-50 border-t border-brand-100">
          <span className="font-semibold text-brand-900">JUMLA (Amana)</span>
          <span className="font-bold text-brand-900">{money(jumlaAmana)}</span>
        </div>
        <Row
          label="Pesa iliyotumwa Jimbo"
          value={entry.deposited ? formatMoney(jumlaAmana) : "0.00"}
        />
      </Section>

      {/* B: KANISA */}
      <Section title="B: Pesa ya Kanisa" icon={<FiBriefcase size={16} />}>
        <Row
          icon={<FiTrendingUp size={14} />}
          label="42% Sadaka (Kanisa)"
          value={formatMoney(entry.sadaka_42_local)}
        />
        <Row
          icon={<FiBriefcase size={14} />}
          label="Majengo"
          value={formatMoney(entry.majengo_local)}
        />
        <Row
          icon={<FiGift size={14} />}
          label="Makambi (Local)"
          value={formatMoney(entry.camps_local)}
        />
        {localSpecials.map((s, i) => (
          <Row
            key={s.id || i}
            icon={<FiGift size={14} />}
            label={s.name || "Sadaka Maalum"}
            value={formatMoney(s.amount)}
          />
        ))}
        {(entry.dept_incomes || [])
          .filter((item) => toNumber(item.amount) > 0)
          .map((item) => (
            <Row
              key={item.department}
              icon={<FiBriefcase size={14} />}
              label={getDeptName(item.department, item.department_name)}
              value={formatMoney(item.amount)}
            />
          ))}
        <div className="flex justify-between items-center px-4 py-3 bg-emerald-50 border-t border-emerald-100">
          <span className="font-semibold text-emerald-900">JUMLA (Kanisa)</span>
          <span className="font-bold text-emerald-900">
            {money(jumlaKanisa)}
          </span>
        </div>
      </Section>

      {/* SALIO / BENKI */}
      <Section title="Salio / Benki" icon={<FiDollarSign size={16} />}>
        <Row
          label="Salio Pungufu / Zidio"
          value={formatMoney(entry.salio_pungufu_zidio)}
        />
        <Row label="Benki iliyopokelewa" value={entry.bank_name || "Hakuna"} />
      </Section>

      {/* SAHIHI */}
      <Section title="Sahihi za Fomu" icon={<FiUser size={16} />}>
        <Row label="Mhazini wa Kanisa" value={entry.mhazini_name || "Hakuna"} />
        <Row
          label="Mzee wa Kanisa"
          value={entry.mzee_kanisa_name || "Hakuna"}
        />
        <Row
          label="Mchungaji wa Mtaa"
          value={entry.mchungaji_mtaa_name || "Hakuna"}
        />
      </Section>

      {/* METADATA */}
      <Section title="Taarifa za Kumbukumbu" icon={<FiUser size={16} />}>
        <Row label="Aliyeweka" value={entry.entered_by || "Hakuna"} />
        <Row label="Aliyeidhinisha" value={entry.approved_by || "Hakuna"} />
        <Row
          label="Tarehe ya kuidhinisha"
          value={entry.approved_at ? dateFmt(entry.approved_at) : "Hakuna"}
        />
      </Section>

      {/* APPROVE ACTION */}
      {!entry.closed && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-sm text-slate-600">
            Ingizo hili bado halijafungwa. Idhinisha ili kuifunga.
          </div>
          {!confirming ? (
            <button
              type="button"
              className="btn-success inline-flex items-center gap-1"
              onClick={() => setConfirming(true)}
            >
              <FiCheck size={16} /> Idhinisha &amp; Funga
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn-success inline-flex items-center gap-1 disabled:opacity-50"
                onClick={() => void approve()}
                disabled={approving}
              >
                {approving ? (
                  <>
                    <FiLoader className="animate-spin" size={14} />{" "}
                    Inaidhinisha...
                  </>
                ) : (
                  <>
                    <FiCheck size={14} /> Ndiyo
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn inline-flex items-center gap-1"
                onClick={() => setConfirming(false)}
                disabled={approving}
              >
                <FiX size={14} /> Hapana
              </button>
            </div>
          )}
        </div>
      )}

      {/* ---------- OFFSCREEN PDF ---------- */}
      <div
        id={`entry-pdf-${entry.id}`}
        style={{
          position: "fixed",
          left: "-10000px",
          top: 0,
          width: "750px",
          background: "#ffffff",
          color: "#1e293b",
          padding: "45px",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <PdfDocument
          entry={entry}
          jumlaAmana={jumlaAmana}
          jumlaKanisa={jumlaKanisa}
          jumlaYote={jumlaYote}
          getDeptName={getDeptName}
        />
      </div>
    </div>
  );
}

// ============================================================
// SUB-COMPONENTS
// ============================================================
function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-brand-50">
        <span className="text-brand-700">{icon}</span>
        <h2 className="font-semibold text-brand-800 text-sm">{title}</h2>
      </div>
      <div className="divide-y divide-slate-100">{children}</div>
    </div>
  );
}

function Row({
  icon,
  label,
  value,
}: {
  icon?: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-brand-50/40">
      <span className="text-slate-600 flex items-center gap-2">
        {icon && <span className="text-slate-400">{icon}</span>}
        {label}
      </span>
      <span className="font-medium text-slate-800">{value}</span>
    </div>
  );
}

// ============================================================
// PDF DOCUMENT (matches the official form)
// ============================================================
function PdfDocument({
  entry,
  jumlaAmana,
  jumlaKanisa,
  jumlaYote,
  getDeptName,
}: {
  entry: Entry;
  jumlaAmana: number;
  jumlaKanisa: number;
  jumlaYote: number;
  getDeptName: (id: string, fallback?: string) => string;
}) {
  const secSpecials = entry.special_offerings.filter(
    (s) => s.bucket === "SEC"
  );
  const localSpecials = entry.special_offerings.filter(
    (s) => s.bucket === "LOCAL"
  );
  const depts = entry.dept_incomes.filter((d) => toNumber(d.amount) > 0);

  const rowStyle = (bold = false): React.CSSProperties => ({
    display: "flex",
    justifyContent: "space-between",
    gap: "20px",
    padding: "6px 10px",
    fontSize: "13px",
    borderBottom: "1px solid #e2e8f0",
    fontWeight: bold ? "bold" : "normal",
    background: bold ? "#f8fafc" : "transparent",
  });

  const sectionHeader = (): React.CSSProperties => ({
    padding: "8px 10px",
    fontSize: "12px",
    fontWeight: "bold",
    background: "#e2e8f0",
    borderTop: "1px solid #94a3b8",
    borderBottom: "1px solid #94a3b8",
    textTransform: "uppercase",
  });

  return (
    <div>
      {/* HEADER */}
      <div style={{ textAlign: "center", marginBottom: "12px" }}>
        <div style={{ fontSize: "16px", fontWeight: "bold" }}>
          SEVENTH DAY ADVENTIST CHURCH
        </div>
        <div style={{ fontSize: "12px", color: "#475569" }}>
          SOUTHERN TANZANIA UNION MISSION
        </div>
        <div style={{ fontSize: "12px", color: "#475569" }}>
          SOUTH-EAST TANZANIA CONFERENCE
        </div>
        <div style={{ fontSize: "12px", color: "#475569" }}>
          P.O BOX 6923, Dar-es-Salaam-Tanzania
        </div>
        <div
          style={{
            fontSize: "11px",
            textAlign: "right",
            marginTop: "4px",
          }}
        >
          No. {entry.receipt_no || ""}
        </div>
      </div>

      <div
        style={{
          textAlign: "center",
          fontWeight: "bold",
          textDecoration: "underline",
          fontSize: "14px",
          marginBottom: "12px",
        }}
      >
        TAARIFA YA MHAZINI WA KANISA YA KILA MWEZI
      </div>

      {/* META */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: "12px",
          marginBottom: "12px",
        }}
      >
        <div>
          <b>JINA LA KANISA:</b> {entry.church_name || entry.church}
        </div>
        <div>
          <b>MTAK:</b> {entry.area || "Hakuna"}
        </div>
        <div>
          <b>TAREHE YA TAARIFA:</b> {entry.report_date || entry.date}
        </div>
      </div>

      {/* TABLE */}
      <div style={{ border: "1px solid #94a3b8" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "6px 10px",
            background: "#e2e8f0",
            fontWeight: "bold",
            fontSize: "12px",
          }}
        >
          <span>TAREHE YA MATOLEO: {entry.date}</span>
          <span>KIASI (TZS)</span>
        </div>

        {/* A: AMANA */}
        <div style={sectionHeader()}>A: Pesa ya Amana (Jimbo)</div>
        <div style={rowStyle()}>
          <span>Zaka</span>
          <span>{formatMoney(entry.tithe)}</span>
        </div>
        <div style={rowStyle()}>
          <span>58% Sadaka</span>
          <span>{formatMoney(entry.sadaka_58_sec)}</span>
        </div>
        <div style={rowStyle()}>
          <span>Sadaka ya Makambi</span>
          <span>{formatMoney(entry.camps_sec)}</span>
        </div>
        {secSpecials.map((s, i) => (
          <div key={i} style={rowStyle()}>
            <span>{s.name}</span>
            <span>{formatMoney(s.amount)}</span>
          </div>
        ))}
        <div style={rowStyle(true)}>
          <span>JUMLA (Amana)</span>
          <span>{money(jumlaAmana)}</span>
        </div>
        <div style={rowStyle()}>
          <span>Pesa iliyotumwa Jimbo</span>
          <span>{entry.deposited ? money(jumlaAmana) : "0.00"}</span>
        </div>

        {/* B: KANISA */}
        <div style={sectionHeader()}>B: Pesa ya Kanisa</div>
        <div style={rowStyle()}>
          <span>42% Sadaka</span>
          <span>{formatMoney(entry.sadaka_42_local)}</span>
        </div>
        <div style={rowStyle()}>
          <span>Majengo</span>
          <span>{formatMoney(entry.majengo_local)}</span>
        </div>
        <div style={rowStyle()}>
          <span>Makambi</span>
          <span>{formatMoney(entry.camps_local)}</span>
        </div>
        {depts.map((d) => (
          <div key={d.department} style={rowStyle()}>
            <span>{getDeptName(d.department, d.department_name)}</span>
            <span>{formatMoney(d.amount)}</span>
          </div>
        ))}
        {localSpecials.map((s, i) => (
          <div key={i} style={rowStyle()}>
            <span>{s.name}</span>
            <span>{formatMoney(s.amount)}</span>
          </div>
        ))}
        <div style={rowStyle(true)}>
          <span>JUMLA (Kanisa)</span>
          <span>{money(jumlaKanisa)}</span>
        </div>

        {/* C: TOTAL */}
        <div style={sectionHeader()}>C: Jumla ya Matoleo A &amp; B</div>
        <div style={rowStyle(true)}>
          <span>JUMLA KUU (A + B)</span>
          <span>{money(jumlaYote)}</span>
        </div>
        <div style={rowStyle()}>
          <span>Salio Pungufu / Zidio</span>
          <span>{formatMoney(entry.salio_pungufu_zidio)}</span>
        </div>
        <div style={rowStyle()}>
          <span>Benki iliyopokelewa</span>
          <span>{entry.bank_name || "Hakuna"}</span>
        </div>
      </div>

      {/* SIGNATURES */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: "30px",
          fontSize: "12px",
        }}
      >
        <div style={{ width: "30%" }}>
          <b>IMETAYARISHWA NA:</b>
          <br />
          MHAZINI WA KANISA
          <br />
          <div
            style={{
              borderBottom: "1px solid #334155",
              height: "28px",
              margin: "6px 0",
            }}
          />
          Jina: {entry.mhazini_name || "Hakuna"}
          <br />
          Tarehe: {entry.date}
        </div>
        <div style={{ width: "30%" }}>
          <b>IMETHIBITISHWA NA:</b>
          <br />
          MZEE WA KANISA
          <br />
          <div
            style={{
              borderBottom: "1px solid #334155",
              height: "28px",
              margin: "6px 0",
            }}
          />
          Jina: {entry.mzee_kanisa_name || "Hakuna"}
        </div>
        <div style={{ width: "30%" }}>
          <b>IMEPOKELEWA NA:</b>
          <br />
          MCHUNGAJI WA MTAA
          <br />
          <div
            style={{
              borderBottom: "1px solid #334155",
              height: "28px",
              margin: "6px 0",
            }}
          />
          Jina: {entry.mchungaji_mtaa_name || "Hakuna"}
        </div>
      </div>

      <div
        style={{
          fontSize: "11px",
          fontStyle: "italic",
          marginTop: "18px",
          color: "#475569",
        }}
      >
        NB: Taarifa hii iambatanishwe na payslip za Benki na risti ya
        Mchungaji.
      </div>
    </div>
  );
}