import { useEffect, useState } from "react";
import { NavLink, useNavigate, Outlet } from "react-router-dom";
import { api } from "../services/api";
import { useSeller } from "../context/SellerContext";
import { useAuth } from "../context/AuthContext";
import { Moon, Sun, Upload, LayoutDashboard, DollarSign, Megaphone, Package, MessageSquare, Brain, ShieldCheck, Building2, History as HistoryIcon, Settings as SettingsIcon, Sparkles, ChevronRight, User } from "lucide-react";

const AGENTS = [
  { to: "/finance", label: "Finance", color: "finance", icon: <DollarSign size={16} /> },
  { to: "/marketing", label: "Marketing", color: "marketing", icon: <Megaphone size={16} /> },
  { to: "/inventory", label: "Inventory", color: "inventory", icon: <Package size={16} /> },
  { to: "/customer", label: "Customer", color: "customer", icon: <MessageSquare size={16} /> },
  { to: "/analyst", label: "Analyst", color: "analyst", icon: <Brain size={16} /> },
  { to: "/verification", label: "Verification", color: "verify", icon: <ShieldCheck size={16} /> },
];

const TOOLS = [
  { to: "/upload", label: "Upload Data", icon: Upload },
  { to: "/analyze", label: "Ask SELLERIQ", icon: Sparkles },
  { to: "/onboard", label: "Onboard", icon: Building2 },
  { to: "/history", label: "History", icon: HistoryIcon },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

export default function AppShell() {
  const { seller, theme, toggleTheme } = useSeller();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [aiStatus, setAiStatus] = useState<any>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    api.aiStatus().then(setAiStatus).catch(() => setAiStatus({ available: false }));
  }, []);

  return (
    <div className="min-h-screen flex bg-zinc-50 dark:bg-zinc-950">
      {/* Sidebar */}
      <aside className={`${collapsed ? "w-[68px]" : "w-64"} shrink-0 border-r border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 flex flex-col transition-all duration-300 ease-in-out`}>
        {/* Logo */}
        <div className="px-4 py-5 border-b border-zinc-100 dark:border-zinc-800/60 flex items-center justify-between">
          {!collapsed && (
            <div className="animate-fade-in">
              <div className="text-lg font-bold tracking-tight bg-gradient-to-r from-zinc-900 to-zinc-600 dark:from-zinc-100 dark:to-zinc-400 bg-clip-text text-transparent">SELLERIQ</div>
              <div className="text-[11px] text-zinc-400 dark:text-zinc-500 font-medium">AI Workforce</div>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <ChevronRight size={16} className={`transition-transform duration-200 ${collapsed ? "rotate-180" : ""}`} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1 scrollbar-thin">
          <div className="text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500 px-3 pt-2 pb-1.5 font-semibold">
            {!collapsed && "Overview"}
          </div>
          <NavItem to="/" label="Dashboard" icon={<LayoutDashboard size={16} />} color="zinc" collapsed={collapsed} />

          <div className="text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500 px-3 pt-4 pb-1.5 font-semibold">
            {!collapsed && "AI Agents"}
          </div>
          {AGENTS.map((a) => (
            <NavItem key={a.to} to={a.to} label={a.label} icon={a.icon} color={a.color} collapsed={collapsed} />
          ))}

          <div className="text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500 px-3 pt-4 pb-1.5 font-semibold">
            {!collapsed && "Tools"}
          </div>
          {TOOLS.map((t) => (
            <NavItem key={t.to} to={t.to} label={t.label} icon={<t.icon size={16} />} color="zinc" collapsed={collapsed} />
          ))}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-zinc-100 dark:border-zinc-800/60 space-y-3">
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="w-full flex items-center gap-2 p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-colors"
            title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
          >
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            {!collapsed && <span className="text-xs">{theme === "light" ? "Dark mode" : "Light mode"}</span>}
          </button>

          {/* User section */}
          {user ? (
            <div className={`flex items-center gap-2 ${collapsed ? "justify-center" : "justify-between"}`}>
              <div className="flex items-center gap-2 min-w-0">
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold shrink-0">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                {!collapsed && (
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{user.name}</div>
                    <div className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{user.email}</div>
                  </div>
                )}
              </div>
              {!collapsed && (
                <button
                  onClick={() => { logout(); navigate("/login"); }}
                  className="text-[11px] text-zinc-400 hover:text-red-500 font-medium transition-colors shrink-0"
                >
                  Logout
                </button>
              )}
            </div>
          ) : (
            <button
              onClick={() => navigate("/login")}
              className="w-full flex items-center gap-2 p-2 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 transition-colors"
            >
              <User size={16} />
              {!collapsed && <span className="text-xs font-medium">Sign in</span>}
            </button>
          )}

          {/* Seller badge */}
          {seller ? (
            <div className={`text-[11px] text-zinc-400 dark:text-zinc-500 px-1 ${collapsed ? "text-center" : ""}`}>
              {collapsed ? "🏪" : (
                <div className="truncate">
                  <span className="font-medium text-zinc-500 dark:text-zinc-400">{seller.name}</span>
                  <span className="mx-1">·</span>
                  <span className="capitalize">{seller.business_type}</span>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => navigate("/onboard")}
              className={`w-full flex items-center gap-2 p-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors ${collapsed ? "justify-center" : ""}`}
            >
              <Building2 size={16} />
              {!collapsed && <span className="text-xs">Set up your store</span>}
            </button>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0 flex flex-col">
        <TopBar aiStatus={aiStatus} />
        <div className="flex-1 p-6 max-w-7xl mx-auto w-full overflow-y-auto scrollbar-thin">
          <div className="animate-fade-in-up">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}

const COLOR_CLASSES: Record<string, { active: string; inactive: string }> = {
  zinc: { active: "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium", inactive: "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50" },
  finance: { active: "bg-finance-soft dark:bg-finance/15 text-finance font-medium", inactive: "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50" },
  marketing: { active: "bg-marketing-soft dark:bg-marketing/15 text-marketing font-medium", inactive: "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50" },
  inventory: { active: "bg-inventory-soft dark:bg-inventory/15 text-inventory font-medium", inactive: "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50" },
  customer: { active: "bg-customer-soft dark:bg-customer/15 text-customer font-medium", inactive: "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50" },
  analyst: { active: "bg-analyst-soft dark:bg-analyst/15 text-analyst font-medium", inactive: "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50" },
  verify: { active: "bg-verify-soft dark:bg-verify/15 text-verify font-medium", inactive: "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50" },
};

function NavItem({ to, label, icon, color, collapsed }: { to: string; label: string; icon: any; color: string; collapsed: boolean }) {
  const c = COLOR_CLASSES[color] || COLOR_CLASSES.zinc;
  return (
    <NavLink
      to={to}
      end={to === "/"}
      className={({ isActive }) =>
        `flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-all duration-150 ${isActive ? c.active : c.inactive} ${collapsed ? "justify-center px-2" : ""}`
      }
    >
      <span className="w-5 h-5 flex items-center justify-center shrink-0">{icon}</span>
      {!collapsed && <span className="truncate">{label}</span>}
    </NavLink>
  );
}

function TopBar({ aiStatus }: { aiStatus: any }) {
  return (
    <div className="h-16 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl flex items-center px-6 justify-between sticky top-0 z-10">
      <div className="flex items-center gap-3">
        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
          <Sparkles size={16} className="text-white" />
        </div>
        <div>
          <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Dashboard</div>
          <div className="text-[11px] text-zinc-400 dark:text-zinc-500">Your AI-powered business intelligence</div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {aiStatus?.available ? (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/50">
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">AI Active</span>
            <span className="text-[10px] text-emerald-600/70 dark:text-emerald-500/70">{aiStatus.model}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50">
            <div className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">Rule-based</span>
          </div>
        )}
      </div>
    </div>
  );
}