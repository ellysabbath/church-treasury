import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiMenu, FiChevronsLeft, FiChevronsRight,
  FiSearch, FiUser, FiSettings, FiLogOut, FiChevronDown,
} from "react-icons/fi";
import { currentUser, logout } from "../lib/auth";
import type { AutoResult } from "../lib/autoSubmit";

type Props = {
  auto: AutoResult | null;
  onMenu: () => void;
  onToggleCollapse: () => void;
  collapsed: boolean;
};

export default function Topbar({ auto, onMenu, onToggleCollapse, collapsed }: Props) {
  const user = currentUser();
  const nav = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    nav(`/search?q=${encodeURIComponent(query)}`);
    setSearchOpen(false);
  };

  const initials = (user?.name ?? "?")
    .split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <header className="bg-white border-b border-slate-200 h-16 px-3 md:px-6 flex items-center gap-3 shrink-0 relative z-30 print:hidden">
      <button onClick={onMenu} className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-brand-50 hover:text-brand-600 transition-colors" aria-label="Open menu">
        <FiMenu size={22} />
      </button>

      <button
        onClick={onToggleCollapse}
        className="hidden md:inline-flex p-2 rounded-lg text-slate-600 hover:bg-brand-50 hover:text-brand-600 transition-colors"
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <FiChevronsRight size={20} /> : <FiChevronsLeft size={20} />}
      </button>

      <div className="hidden lg:block font-semibold text-slate-800 truncate">
        Local Church Treasury System
      </div>

      {/* Search desktop */}
      <form
        onSubmit={submitSearch}
        className="flex-1 max-w-md mx-auto hidden sm:flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3
                   focus-within:ring-2 focus-within:ring-brand-200 focus-within:border-brand-400 transition"
      >
        <FiSearch className="text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tafuta ukurasa, idara, ripoti..."
          className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700 placeholder:text-slate-400"
        />
      </form>

      <button
        onClick={() => setSearchOpen((v) => !v)}
        className="sm:hidden p-2 rounded-lg text-slate-600 hover:bg-brand-50 hover:text-brand-600 transition-colors"
        aria-label="Search"
      >
        <FiSearch size={20} />
      </button>

      <div className="hidden md:flex items-center gap-2">
        {auto?.overdue && (
          <span className="bg-red-50 text-red-700 border border-red-200 text-xs px-2 py-1 rounded-lg font-medium animate-pulse">
            INACHELEWA
          </span>
        )}
        {auto?.submitted && (
          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs px-2 py-1 rounded-lg font-medium">
            Auto-submitted
          </span>
        )}
      </div>

      {/* Profile */}
      <div className="relative ml-auto" ref={ref}>
        <button
          onClick={() => setProfileOpen((v) => !v)}
          className="flex items-center gap-2 rounded-full md:rounded-lg p-1 md:px-2 md:py-1
                     hover:bg-brand-50 transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-brand-600 text-white flex items-center justify-center text-sm font-bold">
            {initials}
          </div>
          <div className="hidden md:block text-left">
            <div className="text-sm font-medium text-slate-800 leading-tight truncate max-w-[120px]">
              {user?.name ?? "Mtumiaji"}
            </div>
            <div className="text-[10px] text-slate-500 uppercase leading-tight">{user?.role}</div>
          </div>
          <FiChevronDown className="hidden md:block text-slate-400" size={16} />
        </button>

        {profileOpen && (
          <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden z-50">
            <div className="px-4 py-3 border-b border-slate-100 bg-brand-50">
              <div className="text-sm font-semibold truncate text-slate-800">{user?.name}</div>
              <div className="text-xs text-slate-500 truncate">@{user?.username}</div>
            </div>
            <Link to="/profile" onClick={() => setProfileOpen(false)}
              className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-brand-50 hover:text-brand-700 transition-colors">
              <FiUser /> My Profile
            </Link>
            <Link to="/settings" onClick={() => setProfileOpen(false)}
              className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-brand-50 hover:text-brand-700 transition-colors">
              <FiSettings /> Settings
            </Link>
            <div className="border-t border-slate-100" />
            <button
              onClick={() => { setProfileOpen(false); logout(); nav("/login"); }}
              className="w-full flex items-center gap-2 text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
            >
              <FiLogOut /> Logout
            </button>
          </div>
        )}
      </div>

      {searchOpen && (
        <div className="absolute top-16 left-0 right-0 bg-white p-3 border-b border-slate-200 sm:hidden shadow z-40">
          <form onSubmit={submitSearch} className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3">
            <FiSearch className="text-slate-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tafuta..."
              className="w-full bg-transparent outline-none text-sm px-2 py-2 text-slate-700"
            />
          </form>
        </div>
      )}
    </header>
  );
}