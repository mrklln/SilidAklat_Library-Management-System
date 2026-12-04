import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { useAuthStore } from "../../store/useAuthStore";

export default function DashboardLayout({ links }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (!user) return <Navigate to="/login" replace />;

  const isAdmin = user.role === "admin";
  let searchPath = isAdmin ? "/admin/books" : "/member/books";
  let searchPlaceholder = "Search books...";

  if (isAdmin && location.pathname.startsWith("/admin/members")) {
    searchPath = "/admin/members";
    searchPlaceholder = "Search members...";
  } else if (isAdmin && location.pathname.startsWith("/admin/loans")) {
    searchPath = "/admin/loans";
    searchPlaceholder = "Search loans...";
  }

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800">
      <Sidebar links={links} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:pl-64">
        <Topbar
          onMenuClick={() => setSidebarOpen(true)}
          searchPath={searchPath}
          searchPlaceholder={searchPlaceholder}
          profilePath={user?.role === "admin" ? "/admin/profile" : "/member/profile"}
        />
        <main className="px-4 pb-10 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}