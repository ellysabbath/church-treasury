export default function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    INASUBIRI: "bg-slate-100 text-slate-700",
    AMEKAGULIWA: "bg-yellow-100 text-yellow-800",
    IMEIDHINISHWA: "bg-green-100 text-green-800",
    IMEKATAA: "bg-red-100 text-red-800",
    IMELIPWA: "bg-blue-100 text-blue-800",
  };
  return (
    <span className={`px-2 py-0.5 rounded text-xs ${map[status] ?? "bg-slate-100"}`}>
      {status}
    </span>
  );
}