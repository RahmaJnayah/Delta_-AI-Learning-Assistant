import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, ChevronDown, User, LogOut, ShieldCheck, LineChart, Upload } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { initials } from "../utils/format";

const titles = [
  ["/admin/users", "Users"],
  ["/admin/documents", "All documents"],
  ["/admin", "Admin overview"],
  ["/dashboard", "Dashboard"],
  ["/documents", "Documents"],
  ["/flashcards", "Flashcards"],
  ["/quizzes", "Quizzes"],
  ["/favorites", "Favorites"],
  ["/analytics", "Learning analytics"],
  ["/profile", "Profile"],
];

const Header = ({ toggleSidebar }) => {
  const { user, logout, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const username = user?.username || user?.name || "Student";
  const current = titles.find(([p]) => pathname.startsWith(p))?.[1] || "";

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-30 border-b border-ink-100/80 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button onClick={toggleSidebar} aria-label="Open menu" className="btn-icon lg:hidden">
            <Menu size={20} />
          </button>
          <p className="text-sm font-semibold text-ink-500">{current}</p>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/documents" className="btn-secondary hidden !py-2 sm:inline-flex">
            <Upload size={15} />
            Upload PDF
          </Link>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="flex items-center gap-2.5 rounded-xl py-1.5 pl-1.5 pr-2 transition-colors hover:bg-white"
              aria-haspopup="menu"
              aria-expanded={open}
            >
              <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-ink-900 text-xs font-bold text-marker">
                {user?.profileImage ? <img src={user.profileImage} alt="" className="h-full w-full object-cover" /> : initials(username)}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block max-w-[140px] truncate text-sm font-semibold leading-4 text-ink-900">{username}</span>
                <span className="block text-[11px] text-ink-400">{isAdmin ? "Administrator" : "Student"}</span>
              </span>
              <ChevronDown size={15} className={`text-ink-400 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
              <div role="menu" className="absolute right-0 mt-2 w-60 animate-flip-in overflow-hidden rounded-2xl border border-ink-100 bg-white p-1.5 shadow-xl shadow-ink-900/10">
                <div className="px-3 py-2.5">
                  <p className="truncate text-sm font-semibold text-ink-900">{username}</p>
                  <p className="truncate text-xs text-ink-400">{user?.email}</p>
                </div>
                <div className="my-1 h-px bg-ink-100" />
                <MenuLink to="/profile" icon={User}>Profile & settings</MenuLink>
                <MenuLink to="/analytics" icon={LineChart}>Learning analytics</MenuLink>
                {isAdmin && <MenuLink to="/admin" icon={ShieldCheck}>Admin console</MenuLink>}
                <div className="my-1 h-px bg-ink-100" />
                <button
                  type="button"
                  onClick={() => { logout(); navigate("/login"); }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-ink hover:bg-rose-50"
                >
                  <LogOut size={16} />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

const MenuLink = ({ to, icon: Icon, children }) => (
  <Link to={to} role="menuitem" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-900">
    <Icon size={16} className="text-ink-400" />
    {children}
  </Link>
);

export default Header;
