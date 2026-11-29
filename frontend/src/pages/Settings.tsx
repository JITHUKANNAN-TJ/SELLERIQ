import { Settings as SettingsIcon, User, Brain, Globe, Palette, AlertTriangle, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useSeller } from "../context/SellerContext";
import { EmptyState } from "../components/ui/Loading";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import { api } from "../services/api";

export default function Settings() {
  const { seller, theme, toggleTheme } = useSeller();
  const [status, setStatus] = useState<any>(null);
  const [webResearch, setWebResearch] = useState(true);
  const [savingWeb, setSavingWeb] = useState(false);

  useEffect(() => {
    api.aiStatus().then(setStatus).catch(() => setStatus({ available: false }));
    api.webResearch().then((r) => setWebResearch(r.enabled)).catch(() => {});
  }, []);

  if (!seller) return <EmptyState title="No seller profile" />;

  const toggleWeb = async () => {
    setSavingWeb(true);
    try {
      const r = await api.setWebResearch(!webResearch);
      setWebResearch(r.enabled);
    } catch {
      // keep previous state on failure
    } finally {
      setSavingWeb(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <AgentHeader icon={<SettingsIcon size={22} />} title="Settings" subtitle="Seller profile & preferences" accent="#64748b" soft="#f1f5f9" />

      {/* Profile */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
        <CardHeader title="Profile" subtitle="Your business information" accent="#64748b" />
        <div className="p-5 space-y-4 text-sm">
          <div className="flex items-center gap-4 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50">
            <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-lg font-bold">
              {seller.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="font-semibold text-zinc-900 dark:text-zinc-100">{seller.name}</div>
              <div className="text-xs text-zinc-500 capitalize">{seller.business_type}</div>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
              <span className="text-zinc-500 flex items-center gap-2"><User size={14} /> Goals</span>
              <span className="font-medium">{seller.goals || "—"}</span>
            </div>
          </div>
        </div>
      </Card>

      {/* AI Engine */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.15s" }}>
        <CardHeader title="AI Engine" subtitle="AI provider and model status" accent="#64748b" />
        <div className="p-5 space-y-4 text-sm">
          <div className="flex items-center justify-between p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                <Brain size={18} className="text-white" />
              </div>
              <div>
                <div className="font-medium">Status</div>
                <div className="text-xs text-zinc-500">Primary AI provider</div>
              </div>
            </div>
            {status?.available ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/50">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Active</span>
                <span className="text-[10px] text-emerald-600/70 dark:text-emerald-500/70">{status.model}</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50">
                <div className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                <span className="text-xs font-medium text-amber-700 dark:text-amber-400">Rule-based</span>
              </div>
            )}
          </div>
          {!status?.available && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30">
              <div className="flex items-start gap-2">
                <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-800 dark:text-amber-300">
                  <div className="font-medium mb-1">To enable real AI agents:</div>
                  <ol className="list-decimal list-inside space-y-0.5">
                    <li>Get a free key at aistudio.google.com</li>
                    <li>Create <code className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/30">backend/.env</code> with <code className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/30">GEMINI_API_KEY=your_key</code></li>
                    <li>Restart the backend server</li>
                  </ol>
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Web Research */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
        <CardHeader title="Web Research" subtitle="Real-time internet research for every agent" accent="#64748b" />
        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1">
            <div className="h-10 w-10 rounded-xl bg-sky-50 dark:bg-sky-900/20 flex items-center justify-center">
              <Globe size={18} className="text-sky-600 dark:text-sky-400" />
            </div>
            <div>
              <div className="font-medium">{webResearch ? "Enabled" : "Disabled"}</div>
              <div className="text-xs text-zinc-500 mt-0.5">
                Agents search live web sources (cached for 1 hour) and cite them.
              </div>
            </div>
          </div>
          <button
            onClick={toggleWeb}
            disabled={savingWeb}
            className={`relative w-12 h-6 rounded-full transition-colors disabled:opacity-50 shrink-0 ${webResearch ? "bg-emerald-500" : "bg-zinc-300 dark:bg-zinc-700"}`}
            aria-label="Toggle web research"
          >
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${webResearch ? "translate-x-6" : ""}`} />
          </button>
        </div>
      </Card>

      {/* Appearance */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.25s" }}>
        <CardHeader title="Appearance" subtitle="Customize your experience" accent="#64748b" />
        <div className="p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
              <Palette size={18} className="text-zinc-600 dark:text-zinc-400" />
            </div>
            <div>
              <div className="font-medium">Theme</div>
              <div className="text-xs text-zinc-500">{theme === "light" ? "Light mode" : "Dark mode"}</div>
            </div>
          </div>
          <button
            onClick={toggleTheme}
            className="px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm font-medium hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors flex items-center gap-2"
          >
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            {theme === "light" ? "Switch to Dark" : "Switch to Light"}
          </button>
        </div>
      </Card>
    </div>
  );
}