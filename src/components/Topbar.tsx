import { Link } from "react-router-dom";
import {
  FiHome, FiChevronDown, FiLogOut, FiUser, FiSettings,
} from "react-icons/fi";
import { useState } from "react";
import { useAuth } from "../lib/AuthContext";

export default function Topbar({ onMenu, onToggleCollapse, collapsed }: any) {
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

  const initials = (user?.name || "?").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <header className="bg-white border-b border-slate-200 h-16 px-3 md:px-6 flex items-center gap-3 shrink-0">
      <button onClick={onMenu} className="md:hidden p-2 rounded-lg hover:bg-brand-50">☰</button>
      <button onClick={onToggleCollapse} className="hidden md:inline-flex p-2 rounded-lg hover:bg-brand-50">
        {collapsed ? "»" : "«"}
      </button>

      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-md bg-brand-100 text-brand-700 flex items-center justify-center">
          <FiHome size={14} />
        </div>
        <div className="hidden sm:block">
          <div className="text-xs font-semibold">{user?.church_name || "Mtaa"}</div>
          <div className="text-[10px] text-slate-500">{user?.role_display}</div>
        </div>
      </div>

      <div className="relative ml-auto">
        <button onClick={() => setProfileOpen((v) => !v)} className="flex items-center gap-2 p-1 rounded-full hover:bg-brand-50">
          <div className="w-9 h-9 rounded-full bg-brand-600 text-white flex items-center justify-center text-sm font-bold">
            {initials}
          </div>
          <div className="hidden md:block text-left">
            <div className="text-sm font-medium">{user?.name}</div>
            <div className="text-[10px] text-slate-500">{user?.role_display}</div>
          </div>
          <FiChevronDown size={14} className="text-slate-400" />
        </button>

        {profileOpen && (
          <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden z-50">
            <div className="px-4 py-3 border-b border-slate-100 bg-brand-50">
              <div className="text-sm font-semibold">{user?.name}</div>
              <div className="text-xs text-slate-500">@{user?.username}</div>
              <div className="text-[10px] text-brand-700 font-medium mt-0.5">{user?.role_display}</div>
            </div>
            <Link to="/profile" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-brand-50">
              <FiUser /> My Profile
            </Link>
            <Link to="/settings" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-brand-50">
              <FiSettings /> Settings
            </Link>
            <div className="border-t border-slate-100" />
            <button onClick={logout} className="w-full flex items-center gap-2 text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50">
              <FiLogOut /> Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}