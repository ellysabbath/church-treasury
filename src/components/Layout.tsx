import { useState } from "react";
import { Outlet } from "react-router-dom";
import { useAutoSubmit } from "../lib/autoSubmit";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import Footer from "./Footer";

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const auto = useAutoSubmit();

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-50 flex">
      <Sidebar
        open={sidebarOpen}
        collapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0 h-full">
        <Topbar
          auto={auto}
          onMenu={() => setSidebarOpen(true)}
          onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
          collapsed={sidebarCollapsed}
        />
        <main className="flex-1 overflow-y-auto scroll-blue p-4 md:p-6">
          <div className="max-w-[1400px] mx-auto w-full">
            <Outlet />
          </div>
        </main>
        <div className="shrink-0 bg-slate-50 px-4 md:px-6 pb-4 pt-2">
          <div className="max-w-[1400px] mx-auto">
            <Footer />
          </div>
        </div>
      </div>
    </div>
  );
}