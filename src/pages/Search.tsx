import { Link, useSearchParams } from "react-router-dom";

const PAGES = [
  { to: "/", label: "Dashboard", keys: "dashboard overview nyumbani" },
  { to: "/mtaa", label: "Mtaa Dashboard", keys: "mtaa overview makanisa yote" },
  { to: "/churches", label: "Makanisa", keys: "churches makanisa kanisa" },
  { to: "/entries", label: "Sabbath Entries", keys: "entries sabato maingizo" },
  { to: "/entries/new", label: "New Sabbath Entry", keys: "new entry ongeza" },
  { to: "/sec", label: "SEC Overview", keys: "sec amana conference" },
  { to: "/sec/submissions", label: "SEC Submissions", keys: "submissions tuma" },
  { to: "/church", label: "21 Accounts", keys: "akaunti church kanisa" },
  { to: "/church/expenses", label: "Expenses", keys: "matumizi expenses" },
  { to: "/statement", label: "Financial Statement", keys: "statement financial ripoti" },
  { to: "/reports/sec", label: "SEC Monthly Report", keys: "report monthly ripoti" },
  { to: "/reports/reminders", label: "Reminders", keys: "reminders ukumbusho" },
  { to: "/requisitions", label: "Requisitions", keys: "requisition maombi" },
  { to: "/budget", label: "Budget", keys: "budget bajeti" },
  { to: "/budget/tracking", label: "Budget Tracking", keys: "tracking fuatilia" },
  { to: "/users", label: "Users", keys: "users watumiaji" },
  { to: "/security/audit", label: "Audit Log", keys: "audit log historia" },
  { to: "/security/backup", label: "Backup", keys: "backup nakala" },
  { to: "/settings", label: "Settings", keys: "settings mipangilio" },
  { to: "/profile", label: "My Profile", keys: "profile wasifu" },
];

export default function Search() {
  const [params] = useSearchParams();
  const q = (params.get("q") ?? "").toLowerCase();
  const results = PAGES.filter(
    (p) => p.label.toLowerCase().includes(q) || p.keys.includes(q)
  );

  return (
    <div className="space-y-4">
      <h1 className="page-title">
        Matokeo ya Utafutaji: "{params.get("q") ?? ""}"
      </h1>
      {results.length === 0 ? (
        <div className="card text-slate-500">Hakuna matokeo.</div>
      ) : (
        <div className="grid gap-2">
          {results.map((r) => (
            <Link key={r.to} to={r.to} className="card hover:bg-brand-50 flex justify-between">
              <span>{r.label}</span>
              <span className="text-slate-400 text-sm">{r.to}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}