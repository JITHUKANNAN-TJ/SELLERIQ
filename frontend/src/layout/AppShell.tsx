import { useEffect, useState } from "react";
import { NavLink, useNavigate, Outlet } from "react-router-dom";
import { api } from "../services/api";
import { useSeller } from "../context/SellerContext";
import { useAuth } from "../context/AuthContext";
import { Moon, Sun, Upload, LayoutDashboard, DollarSign, Megaphone, Package, MessageSquare, Brain, ShieldCheck, Building2, History as HistoryIcon, Settings as SettingsIcon, Sparkles } from "lucide-react";

const AGENTS = [
  { to: "/finance", label: "Finance Agent", color: "finance", icon: <DollarSign size={16} /> },
  { to: "/marketing", label: "Marketing Agent", color: "marketing", icon: <Megaphone size={16} /> },
  { to: "/inventory", label: "Inventory Agent", color: "inventory", icon: <Package size={16} /> },
  { to: "/customer", label: "Customer Agent", color: "customer", icon: <MessageSquare size={16} /> },
  { to: "/analyst", label: "Business Analyst", color: "analyst", icon: <Brain size={16} /> },
  { to: "/verification", label: "Verification Layer", color: "verify", icon: <ShieldCheck size={16} /> },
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
  useEffect(() => {
    api.aiStatus().then(setAiStatus).catch(() => setAiStatus({ available: false }));
  }, []);

  return (
    <div className="min-h-screen flex">
      <aside className="w-64 shrink-0 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="text-xl font-bold tracking-tight">SELLERIQ</div>
          <div className="text-xs text-zinc-500">Your AI Workforce</div>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="text-[10px] uppercase tracking-wider text-zinc-400 px-2 pt-2 pb-1">Overview</div>
          <NavItem to="/" label="Dashboard" icon={<LayoutDashboard size={16} />} color="zinc" />
          <div className="text-[10px] uppercase tracking-wider text-zinc-400 px-2 pt-3 pb-1">Agents</div>
          {AGENTS.map((a) => (
            <NavItem key={a.to} to={a.to} label={a.label} icon={a.icon} color={a.color} />
          ))}
          <div className="text-[10px] uppercase tracking-wider text-zinc-400 px-2 pt-3 pb-1">Tools</div>
          {TOOLS.map((t) => (
            <NavItem key={t.to} to={t.to} label={t.label} icon={<t.icon size={16} />} color="zinc" />
          ))}
        </nav>
        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
          <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800">
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          {user ? (
            <div className="flex items-center justify-between">
              <div className="text-xs">
                <div className="font-medium truncate max-w-[120px]">{user.name}</div>
                <div className="text-zinc-500 truncate max-w-[120px]">{user.email}</div>
              </div>
              <button onClick={() => { logout(); navigate("/login"); }} className="text-xs text-red-500 font-medium">Logout</button>
            </div>
          ) : (
            <button onClick={() => navigate("/login")} className="text-xs text-finance font-medium">Sign in</button>
          )}
          {seller ? (
            <div className="text-xs text-zinc-500">{seller.name} · {seller.business_type}</div>
          ) : (
            <button onClick={() => navigate("/onboard")} className="text-xs text-finance font-medium">Onboard -&gt;</button>
          )}
        </div>
      </aside>
      <main className="flex-1 min-w-0">
        <TopBar aiStatus={aiStatus} />
        <div className="p-6 max-w-7xl mx-auto"><Outlet /></div>
      </main>
    </div>
  );
}

const COLOR_CLASSES: Record<string, { active: string; inactive: string }> = {
  zinc: { active: "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium", inactive: "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800" },
  finance: { active: "bg-finance-soft dark:bg-finance/20 text-finance font-medium", inactive: "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800" },
  marketing: { active: "bg-marketing-soft dark:bg-marketing/20 text-marketing font-medium", inactive: "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800" },
  inventory: { active: "bg-inventory-soft dark:bg-inventory/20 text-inventory font-medium", inactive: "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800" },
  customer: { active: "bg-customer-soft dark:bg-customer/20 text-customer font-medium", inactive: "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800" },
  analyst: { active: "bg-analyst-soft dark:bg-analyst/20 text-analyst font-medium", inactive: "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800" },
  verify: { active: "bg-verify-soft dark:bg-verify/20 text-verify font-medium", inactive: "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800" },
};

function NavItem({ to, label, icon, color }: { to: string; label: string; icon: any; color: string }) {
  const c = COLOR_CLASSES[color] || COLOR_CLASSES.zinc;
  return (
    <NavLink
      to={to}
      end={to === "/"}
      className={({ isActive }) => `flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition ${isActive ? c.active : c.inactive}`}
    >
      <span className="w-5 text-center">{icon}</span>
      <span className="truncate">{label}</span>
    </NavLink>
  );
}

function TopBar({ aiStatus }: { aiStatus: any }) {
  return (
    <div className="h-14 border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 backdrop-blur flex items-center px-6 justify-between">
      <div className="text-sm text-zinc-500">SELLERIQ Dashboard</div>
      <div className="flex items-center gap-2">
        {aiStatus?.available ? (
          <span className="text-xs px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
            ● AI Active ({aiStatus.model})
          </span>
        ) : (
          <span className="text-xs px-2 py-1 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
            ● Rule-based (no API key)
          </span>
        )}
      </div>
    </div>
  );
}
