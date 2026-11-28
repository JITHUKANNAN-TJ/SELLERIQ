import { Settings as SettingsIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useSeller } from "../context/SellerContext";
import { EmptyState } from "../components/ui/Loading";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import { api } from "../services/api";

export default function Settings() {
  const { seller, theme, toggleTheme } = useSeller();
  const [status, setStatus] = useState<any>(null);
  useEffect(() => { api.aiStatus().then(setStatus).catch(() => setStatus({ available: false })); }, []);
  if (!seller) return <EmptyState title="No seller profile" />;

  return (
    <div className="space-y-6 max-w-2xl">
      <AgentHeader icon={<SettingsIcon size={22} />} title="Settings" subtitle="Seller profile & preferences" accent="#64748b" soft="#f1f5f9" />
      <Card>
        <CardHeader title="Profile" accent="#64748b" />
        <div className="p-5 space-y-3 text-sm">
          <div className="flex justify-between"><span className="text-zinc-500">Name</span><span className="font-medium">{seller.name}</span></div>
          <div className="flex justify-between"><span className="text-zinc-500">Business type</span><span className="font-medium capitalize">{seller.business_type}</span></div>
          <div className="flex justify-between"><span className="text-zinc-500">Goals</span><span className="font-medium">{seller.goals || "—"}</span></div>
        </div>
      </Card>
      <Card>
        <CardHeader title="AI Engine" accent="#64748b" />
        <div className="p-5 space-y-3 text-sm">
          <div className="flex justify-between items-center">
            <span>Status</span>
            {status?.available ? (
              <span className="px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs">Active · {status.model}</span>
            ) : (
              <span className="px-2 py-1 rounded-full bg-amber-100 text-amber-700 text-xs">Rule-based fallback</span>
            )}
          </div>
          {!status?.available && (
            <div className="text-xs text-zinc-500 space-y-1">
              <p>To enable real AI agents:</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Get a free key at aistudio.google.com</li>
                <li>Create <code>backend/.env</code> with <code>GEMINI_API_KEY=your_key</code></li>
                <li>Restart the backend server</li>
              </ol>
            </div>
          )}
        </div>
      </Card>
      <Card>
        <CardHeader title="Appearance" accent="#64748b" />
        <div className="p-5 flex items-center justify-between">
          <span className="text-sm">Theme</span>
          <button onClick={toggleTheme} className="px-4 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm">
            {theme === "light" ? "Switch to Dark" : "Switch to Light"}
          </button>
        </div>
      </Card>
    </div>
  );
}
