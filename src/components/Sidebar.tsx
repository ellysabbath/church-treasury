// ============================================================
// src/components/Sidebar.tsx
// ============================================================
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
  FiKey,
  FiBookOpen,
  FiHardDrive,
  FiSettings,
  FiInfo,
  FiX,
  FiLayers,
  FiUser,
} from "react-icons/fi";
import type { IconType } from "react-icons";
import { RxZoomIn } from "react-icons/rx";
import { PiUserPlusBold } from "react-icons/pi";
import { useAuth } from "../lib/AuthContext";
import type { Role } from "../lib/AuthContext";

// ============================================================
// TYPES
// ============================================================
type Props = {
  open: boolean;
  collapsed: boolean;
  onClose: () => void;
};

type Item = {
  to: string;
  label: string;
  Icon: IconType;
};

type Group = {
  title: string;
  items: Item[];
  roles?: Role[];
};

// ============================================================
// ROLE CONSTANTS — matching App.tsx
// ============================================================
const ALL_ROLES: Role[] = [
  "MCHUNGAJI",
  "MZEE_KIONGOZI",
  "MHAZINI",
  "MKUU_WA_UWAKILI",
];

const PASTOR: Role[] = ["MCHUNGAJI"];
const PASTOR_ELDER_TREASURER: Role[] = [
  "MCHUNGAJI",
  "MZEE_KIONGOZI",
  "MHAZINI",
];
const PASTOR_LEGAL: Role[] = ["MCHUNGAJI", "MKUU_WA_UWAKILI"];

// ============================================================
// MENU GROUPS
// ============================================================
const groups: Group[] = [
  {
    title: "Muhtasari",
    roles: ALL_ROLES,
    items: [
      { to: "/dashboard", label: "Dashibodi", Icon: FiHome },
      { to: "/mtaa", label: "Dashibodi ya Mtaa", Icon: FiLayers },
      { to: "/churches", label: "Makanisa", Icon: FiHome },
      { to: "/users", label: "Watumiaji", Icon: PiUserPlusBold },
    ],
  },

  {
    title: "Michango",
    roles: ALL_ROLES,
    items: [
      { to: "/entries", label: "Michango ya Sabato", Icon: FiBook },
      { to: "/entries/new", label: "Weka Mchango Mpya", Icon: FiPlusCircle },
      { to: "/entries/history", label: "Historia ya Michango", Icon: FiClock },
    ],
  },

  {
    title: "SEC",
    roles: ALL_ROLES,
    items: [
      { to: "/sec", label: "Muhtasari wa SEC", Icon: FiBarChart2 },
      { to: "/sec/submissions", label: "Mawasilisho", Icon: FiUploadCloud },
      { to: "/sec/special", label: "Sadaka Maalumu", Icon: FiGift },
    ],
  },

  {
    title: "Kanisa",
    roles: ALL_ROLES,
    items: [
      { to: "/church", label: "Akaunti 21", Icon: FiBriefcase },
      { to: "/departments", label: "Idara", Icon: RxZoomIn },
      { to: "/church/expenses", label: "Matumizi", Icon: FiTrendingDown },
      {
        to: "/church/expenses/new",
        label: "Weka Matumizi Mapya",
        Icon: FiPlusCircle,
      },
      {
        to: "/church/bankcash",
        label: "Benki na Fedha Taslimu",
        Icon: FiDollarSign,
      },
    ],
  },

  {
    title: "Taarifa za Fedha",
    roles: ALL_ROLES,
    items: [
      { to: "/statement", label: "Taarifa ya Fedha", Icon: FiFileText },
      {
        to: "/statement/compare",
        label: "Ulinganisho wa Taarifa",
        Icon: FiSliders,
      },
      {
        to: "/statement/print",
        label: "Chapisha Taarifa",
        Icon: FiUploadCloud,
      },
    ],
  },

  {
    title: "Ripoti",
    roles: ALL_ROLES,
    items: [
      { to: "/reports/sec", label: "Ripoti ya SEC ya Mwezi", Icon: FiPieChart },
      { to: "/reports/reminders", label: "Vikumbusho", Icon: FiAlertCircle },
      { to: "/reports/archive", label: "Kumbukumbu", Icon: FiArchive },
      { to: "/reports/departments", label: "Ripoti za Idara", Icon: FiList },
    ],
  },

  {
    title: "Maombi ya Fedha",
    roles: PASTOR_ELDER_TREASURER,
    items: [
      { to: "/requisitions", label: "Orodha ya Maombi", Icon: FiClipboard },
      { to: "/requisitions/new", label: "Ombi Jipya", Icon: FiPlusSquare },
    ],
  },

  {
    title: "Bajeti",
    roles: ALL_ROLES,
    items: [
      { to: "/budget", label: "Bajeti ya Mwaka", Icon: FiTarget },
      { to: "/budget/new", label: "Unda Bajeti", Icon: FiPlusCircle },
      { to: "/budget/split", label: "Mgawanyo wa Mwezi", Icon: FiScissors },
      {
        to: "/budget/tracking",
        label: "Ufuatiliaji wa Bajeti",
        Icon: FiActivity,
      },
      { to: "/budget/transfers", label: "Uhamisho wa Bajeti", Icon: FiRepeat },
    ],
  },

  {
    title: "Usalama na Ukaguzi",
    roles: PASTOR_LEGAL,
    items: [
      {
        to: "/users/permissions",
        label: "Ruhusa za Watumiaji",
        Icon: FiKey,
      },
      { to: "/security/audit", label: "Rekodi za Ukaguzi", Icon: FiBookOpen },
      { to: "/security/backup", label: "Hifadhi Nakala", Icon: FiHardDrive },
    ],
  },

  {
    title: "Mfumo",
    roles: PASTOR,
    items: [{ to: "/settings", label: "Mipangilio", Icon: FiSettings }],
  },

  {
    title: "Akaunti",
    roles: ALL_ROLES,
    items: [
      { to: "/profile", label: "Wasifu Wangu", Icon: FiUser },
      { to: "/about", label: "Kuhusu Mfumo", Icon: FiInfo },
    ],
  },
];

// ============================================================
// MAIN
// ============================================================
export default function Sidebar({ open, collapsed, onClose }: Props) {
  const { user, loading, hasRole } = useAuth();

  if (loading) {
    return (
      <aside className="bg-white border-r border-slate-200 h-full w-64 flex items-center justify-center">
        <span className="text-sm text-slate-400">Inapakia menyu...</span>
      </aside>
    );
  }

  const visibleGroups = groups.filter((group) => {
    if (!group.roles) return true;
    return hasRole(group.roles);
  });

  return (
    <>
      {/* MOBILE OVERLAY */}
      {open && (
        <div
          className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={[
          "bg-white border-r border-slate-200 text-slate-700",
          "flex flex-col h-full z-50 shadow-sm",
          "transition-all duration-300 ease-in-out",
          "fixed md:static top-0 left-0",
          open ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          collapsed ? "md:w-16" : "md:w-64",
          "w-64",
        ].join(" ")}
      >
        {/* LOGO */}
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
                  {user?.name ?? "Mfumo wa Hazina"}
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
            aria-label="Funga menyu"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden scroll-blue px-2 py-3">
          {visibleGroups.map((group) => (
            <div key={group.title} className="mb-3">
              {!collapsed && (
                <div className="text-[10px] uppercase tracking-wider text-slate-400 px-3 mb-1 font-semibold">
                  {group.title}
                </div>
              )}

              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end
                  onClick={onClose}
                  title={collapsed ? item.label : undefined}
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
                      <item.Icon
                        size={18}
                        className={
                          isActive
                            ? "text-brand-600"
                            : "text-slate-400 group-hover:text-brand-600 transition-colors"
                        }
                      />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* FOOTER */}
        <div className="px-3 py-3 border-t border-slate-200 text-[10px] text-slate-400 shrink-0 text-center">
          {collapsed ? "v2.0" : "v2.0 - Mfumo wa Hazina"}
        </div>
      </aside>
    </>
  );
}