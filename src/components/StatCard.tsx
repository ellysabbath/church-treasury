export default function StatCard({
  label,
  value,
  tone = "slate",
}: {
  label: string;
  value: string;
  tone?: "slate" | "green" | "red" | "blue" | "yellow";
}) {
  const toneMap = {
    slate: "bg-white border-slate-200",
    green: "bg-emerald-50 border-emerald-200 text-emerald-800",
    red: "bg-red-50 border-red-200 text-red-800",
    blue: "bg-brand-50 border-brand-200 text-brand-800",
    yellow: "bg-amber-50 border-amber-200 text-amber-800",
  };
  return (
    <div className={`rounded-xl border p-4 shadow-sm ${toneMap[tone]}`}>
      <div className="text-xs font-medium opacity-70">{label}</div>
      <div className="text-lg font-bold mt-1">{value}</div>
    </div>
  );
}