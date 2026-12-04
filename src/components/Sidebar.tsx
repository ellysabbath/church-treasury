import { NavLink } from "react-router-dom";
import {
  FiHome,
  FiBook,
  FiPlusCircle,
  FiClock,
  FiBarChart2,
  FiUploadCloud,
  FiGift,
  FiBriefcase,
  FiTrendingDown,
  FiDollarSign,
  FiFileText,
  FiSliders,
  FiPieChart,
  FiAlertCircle,
  FiArchive,
  FiList,
  FiClipboard,
  FiPlusSquare,
  FiTarget,
  FiScissors,
  FiActivity,
  FiRepeat,
  FiUsers,
  FiKey,
  FiBookOpen,
  FiHardDrive,
  FiSettings,
  FiInfo,
  FiX,
  FiLayers,
} from "react-icons/fi";
import type { IconType } from "react-icons";
import { currentUser } from "../lib/auth";
import { RxZoomIn } from "react-icons/rx";

type Props = { open: boolean; collapsed: boolean; onClose: () => void };
type Item = { to: string; label: string; Icon: IconType };
type Group = { title: string; items: Item[]; roles?: string[] };

const groups: Group[] = [
  {
    title: "Overview",
    items: [
      { to: "/dashboard", label: "Dashboard", Icon: FiHome },
      { to: "/mtaa", label: "Mtaa Dashboard", Icon: FiLayers },
      { to: "/churches", label: "Makanisa", Icon: FiHome },
    ],
  },
  {
    title: "Entries",
    roles: ["MTAa_PASTOR", "TREASURER", "ASSISTANT", "PASTOR", "SECRETARY", "BOARD", "AUDITOR"],
    items: [
      { to: "/entries", label: "Sabbath Entries", Icon: FiBook },
      { to: "/entries/new", label: "New Entry", Icon: FiPlusCircle },
      { to: "/entries/history", label: "History", Icon: FiClock },
    ],
  },
  {
    title: "SEC",
    roles: ["MTAa_PASTOR", "TREASURER", "ASSISTANT", "PASTOR", "SECRETARY", "AUDITOR"],
    items: [
      { to: "/sec", label: "SEC Overview", Icon: FiBarChart2 },
      { to: "/sec/submissions", label: "Submissions", Icon: FiUploadCloud },
      { to: "/sec/special", label: "Special Offerings", Icon: FiGift },
    ],
  },
  {
    title: "Church",
    roles: ["MTAa_PASTOR", "TREASURER", "ASSISTANT", "PASTOR", "SECRETARY", "BOARD", "AUDITOR"],
    items: [
      { to: "/church", label: "21 Accounts", Icon: FiBriefcase },
      { to: "/departments", label: "Departments", Icon: RxZoomIn },
      { to: "/church/expenses", label: "Expenses", Icon: FiTrendingDown },
      { to: "/church/expenses/new", label: "New Expense", Icon: FiPlusCircle },
      { to: "/church/bankcash", label: "Bank vs Cash", Icon: FiDollarSign },
    ],
  },
  {
    title: "Statements",
    roles: ["MTAa_PASTOR", "TREASURER", "ASSISTANT", "PASTOR", "SECRETARY", "BOARD", "AUDITOR"],
    items: [
      { to: "/statement", label: "Financial Statement", Icon: FiFileText },
      { to: "/statement/compare", label: "Comparisons", Icon: FiSliders },
      { to: "/statement/print", label: "Print Statement", Icon: FiUploadCloud },
    ],
  },
  {
    title: "Reports",
    roles: ["MTAa_PASTOR", "TREASURER", "ASSISTANT", "PASTOR", "SECRETARY", "BOARD", "AUDITOR"],
    items: [
      { to: "/reports/sec", label: "SEC Monthly", Icon: FiPieChart },
      { to: "/reports/reminders", label: "Reminders", Icon: FiAlertCircle },
      { to: "/reports/archive", label: "Archive", Icon: FiArchive },
      { to: "/reports/departments", label: "Departments", Icon: FiList },
    ],
  },
  {
    title: "Requisitions",
    roles: ["MTAa_PASTOR", "TREASURER", "ASSISTANT", "PASTOR", "SECRETARY", "BOARD", "DEPT_LEADER"],
    items: [
      { to: "/requisitions", label: "List", Icon: FiClipboard },
      { to: "/requisitions/new", label: "New", Icon: FiPlusSquare },
    ],
  },
  {
    title: "Budget",
    roles: ["MTAa_PASTOR", "TREASURER", "ASSISTANT", "PASTOR", "BOARD"],
    items: [
      { to: "/budget", label: "Annual Budget", Icon: FiTarget },
      { to: "/budget/split", label: "Monthly Split", Icon: FiScissors },
      { to: "/budget/tracking", label: "Tracking", Icon: FiActivity },
      { to: "/budget/transfers", label: "Transfers", Icon: FiRepeat },
    ],
  },
  {
    title: "Security",
    roles: ["MTAa_PASTOR", "AUDITOR"],
    items: [
      { to: "/users", label: "Users", Icon: FiUsers },
      { to: "/users/permissions", label: "Permissions", Icon: FiKey },
      { to: "/security/audit", label: "Audit Log", Icon: FiBookOpen },
      { to: "/security/backup", label: "Backup", Icon: FiHardDrive },
    ],
  },
  {
    title: "System",
    items: [
      { to: "/settings", label: "Settings", Icon: FiSettings },
      { to: "/about", label: "About", Icon: FiInfo },
    ],
  },
];

export default function Sidebar({ open, collapsed, onClose }: Props) {
  const me = currentUser();

  // Filter groups by role; groups without roles are shown to everyone
  const visibleGroups = groups.filter(
    (g) => !g.roles || (me && g.roles.includes(me.role))
  );

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm z-40 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={[
          "bg-white border-r border-slate-200 text-slate-700 flex flex-col h-full z-50 shadow-sm",
          "transition-all duration-300 ease-in-out",
          "fixed md:static top-0 left-0",
          open ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          collapsed ? "md:w-16" : "md:w-64",
          "w-64",
        ].join(" ")}
      >
        {/* Logo / header */}
        <div className="flex items-center justify-between px-4 h-16 border-b border-slate-200 shrink-0">
          {!collapsed ? (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center font-bold text-sm">
                H
              </div>
              <div>
                <div className="font-bold text-slate-800 text-sm leading-tight">
                  Hazina
                </div>
                <div className="text-[10px] text-slate-400 leading-tight truncate max-w-[140px]">
                  {me?.name ?? "Mtaa wa Kwembe"}
                </div>
              </div>
            </div>
          ) : (
            <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center font-bold text-sm mx-auto">
              H
            </div>
          )}
          <button
            onClick={onClose}
            className="md:hidden text-slate-400 hover:text-brand-600 p-1"
            aria-label="Close menu"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Scrollable nav */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden scroll-blue px-2 py-3">
          {visibleGroups.map((g) => (
            <div key={g.title} className="mb-3">
              {!collapsed && (
                <div className="text-[10px] uppercase tracking-wider text-slate-400 px-3 mb-1 font-semibold">
                  {g.title}
                </div>
              )}
              {g.items.map((it) => (
                <NavLink
                  key={it.to}
                  to={it.to}
                  end
                  onClick={onClose}
                  title={collapsed ? it.label : undefined}
                  className={({ isActive }) =>
                    [
                      "group flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium",
                      "transition-all duration-150",
                      isActive
                        ? "bg-brand-50 text-brand-700 border-l-2 border-brand-600"
                        : "text-slate-600 hover:bg-brand-50 hover:text-brand-700",
                      collapsed ? "justify-center" : "",
                    ].join(" ")
                  }
                >
                  {({ isActive }) => (
                    <>
                      <it.Icon
                        size={18}
                        className={
                          isActive
                            ? "text-brand-600"
                            : "text-slate-400 group-hover:text-brand-600 transition-colors"
                        }
                      />
                      {!collapsed && <span className="truncate">{it.label}</span>}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* Footer strip */}
        <div className="px-3 py-3 border-t border-slate-200 text-[10px] text-slate-400 shrink-0 text-center">
          {collapsed ? "v2.0" : "v2.0 · Multi-Church"}
        </div>
      </aside>
    </>
  );
}