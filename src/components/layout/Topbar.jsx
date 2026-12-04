import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Search, Bell, ChevronDown, Menu, User, UserCog, LogOut, CheckCheck } from "lucide-react";
import ConfirmModal from "../common/ConfirmModal";
import { useAuthStore } from "../../store/useAuthStore";
import { useNotificationStore } from "../../store/useNotificationStore";

// Closes a dropdown when you click outside it or press Escape.
function useDismiss(ref, active, onClose) {
  useEffect(() => {
    if (!active) return;
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && onClose();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, active, onClose]);
}

export default function Topbar({
  onMenuClick,
  searchPath = "/member/books",
  searchPlaceholder = "Search books...",
  profilePath = "/member/profile",
}) {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const notifications = useNotificationStore((s) => s.items);
  const markAllRead = useNotificationStore((s) => s.markAllRead);

  const [query, setQuery] = useState(params.get("q") || "");
  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const bellRef = useRef(null);
  const menuRef = useRef(null);
  useDismiss(bellRef, bellOpen, () => setBellOpen(false));
  useDismiss(menuRef, menuOpen, () => setMenuOpen(false));

  // keep the box in sync when the page changes the search (e.g. clearing it)
  useEffect(() => {
    setQuery(params.get("q") || "");
  }, [params]);

  const unread = notifications.filter((n) => !n.read).length;

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `${searchPath}?q=${encodeURIComponent(q)}` : searchPath);
  };

  const handleLogout = () => {
    setConfirmOpen(false);
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="relative z-20 flex items-center gap-3 px-4 py-4 sm:px-6">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open menu"
        className="rounded-lg p-2 text-slate-700 hover:bg-slate-200 lg:hidden"
      >
        <Menu className="h-6 w-6" />
      </button>

      {/* search */}
      <form onSubmit={handleSearch} role="search" className="relative w-full max-w-md">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder.replace("...", "")}
          className="w-full rounded-xl bg-slate-200/70 py-3 pl-12 pr-4 text-slate-800 outline-none placeholder:text-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-300"
        />
      </form>

      <div className="ml-auto flex items-center gap-3">
        {/* notifications */}
        <div ref={bellRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setBellOpen((o) => !o);
              setMenuOpen(false);
            }}
            aria-label="Notifications"
            aria-expanded={bellOpen}
            className="relative rounded-lg p-2 text-slate-700 hover:bg-slate-200"
          >
            <Bell className="h-6 w-6" />
            {unread > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>

          {bellOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 max-w-[85vw] overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <h3 className="font-bold text-slate-900">Notifications</h3>
                {unread > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    <CheckCheck className="h-4 w-4" /> Mark all read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-slate-500">
                  No notifications yet.
                </p>
              ) : (
                <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                  {notifications.map((n) => (
                    <li key={n.id} className={`px-4 py-3 text-sm ${n.read ? "" : "bg-indigo-50/60"}`}>
                      <p className="text-slate-800">{n.message}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {new Date(n.time).toLocaleString()}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* user menu */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setMenuOpen((o) => !o);
              setBellOpen(false);
            }}
            aria-expanded={menuOpen}
            className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-200"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-300 text-slate-600">
              <User className="h-6 w-6" />
            </span>
            <span className="hidden font-medium text-slate-900 sm:block">{user?.name}</span>
            <ChevronDown
              className={`hidden h-4 w-4 transition sm:block ${menuOpen ? "rotate-180" : ""}`}
            />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="truncate font-bold text-slate-900">{user?.name}</p>
                <p className="truncate text-xs text-slate-500">{user?.email}</p>
              </div>
              <Link
                to={profilePath}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <UserCog className="h-5 w-5" /> My Profile
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setConfirmOpen(true);
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <LogOut className="h-5 w-5" /> Logout
              </button>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Log out?"
        message="Are you sure you want to log out of your account?"
        confirmText="Log out"
        onConfirm={handleLogout}
        onCancel={() => setConfirmOpen(false)}
      />
    </header>
  );
}