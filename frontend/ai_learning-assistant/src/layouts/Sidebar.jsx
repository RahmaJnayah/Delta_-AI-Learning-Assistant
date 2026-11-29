import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import DeltaLogo from "../components/brand/DeltaLogo";
import {
  LayoutDashboard,
  FileText,
  User,
  LogOut,
  X,
  Layers,
  ClipboardCheck,
  Star,
  LineChart,
  ShieldCheck,
  Users,
  FolderOpen,
} from "lucide-react";

const studyLinks = [
  { to: "/dashboard", icon: LayoutDashboard, text: "Dashboard" },
  { to: "/documents", icon: FileText, text: "Documents" },
  { to: "/flashcards", icon: Layers, text: "Flashcards" },
  { to: "/quizzes", icon: ClipboardCheck, text: "Quizzes" },
  { to: "/favorites", icon: Star, text: "Favorites" },
];

const insightLinks = [
  { to: "/analytics", icon: LineChart, text: "Learning analytics" },
  { to: "/profile", icon: User, text: "Profile" },
];

const adminLinks = [
  { to: "/admin", icon: ShieldCheck, text: "Overview", end: true },
  { to: "/admin/users", icon: Users, text: "Users" },
  { to: "/admin/documents", icon: FolderOpen, text: "All documents" },
];

const NavGroup = ({ title, links, onNavigate }) => (
  <div>
    <p className="px-3 pb-2 text-[11px] font-semibold text-ink-400">{title}</p>
    <div className="space-y-0.5">
      {links.map(({ to, icon: Icon, text, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive ? "bg-white/[0.08] text-white" : "text-ink-300 hover:bg-white/[0.04] hover:text-white"
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-marker transition-opacity ${
                  isActive ? "opacity-100" : "opacity-0"
                }`}
              />
              <Icon size={18} className={isActive ? "text-marker" : "text-ink-400 group-hover:text-ink-200"} />
              <span>{text}</span>
            </>
          )}
        </NavLink>
      ))}
    </div>
  </div>
);

const Sidebar = ({ isSidebarOpen, toggleSidebar }) => {
  const { logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const closeOnMobile = () => {
    if (window.innerWidth < 1024 && isSidebarOpen) toggleSidebar();
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <>
      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 bg-ink-950/50 backdrop-blur-sm lg:hidden" onClick={toggleSidebar} />
      )}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-64 flex-col bg-ink-950 text-white transition-transform duration-300 lg:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 pb-6 pt-6">
          <NavLink to="/dashboard" className="flex items-center gap-2.5" onClick={closeOnMobile}>
            <DeltaLogo variant="dark" size={34} showTagline />
          </NavLink>
          <button onClick={toggleSidebar} className="rounded-lg p-2 text-ink-400 hover:bg-white/5 hover:text-white lg:hidden" aria-label="Close menu">
            <X size={19} />
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
          <NavGroup title="Study" links={studyLinks} onNavigate={closeOnMobile} />
          <NavGroup title="Insights" links={insightLinks} onNavigate={closeOnMobile} />
          {isAdmin && <NavGroup title="Administration" links={adminLinks} onNavigate={closeOnMobile} />}
        </nav>

        <div className="border-t border-white/[0.06] p-3">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-300 transition-colors hover:bg-white/[0.04] hover:text-white"
          >
            <LogOut size={18} className="text-ink-400" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
