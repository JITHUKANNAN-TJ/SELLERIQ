import { useSeller } from "../context/SellerContext";
import { EmptyState } from "../components/ui/Loading";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";

export default function Settings() {
  const { seller, theme, toggleTheme } = useSeller();
  if (!seller) return <EmptyState title="No seller profile" />;

  return (
    <div className="space-y-6 max-w-2xl">
      <AgentHeader icon="⚙️" title="Settings" subtitle="Seller profile & preferences" accent="#64748b" soft="#f1f5f9" />
      <Card>
        <CardHeader title="Profile" accent="#64748b" />
        <div className="p-5 space-y-3 text-sm">
          <div className="flex justify-between"><span className="text-zinc-500">Name</span><span className="font-medium">{seller.name}</span></div>
          <div className="flex justify-between"><span className="text-zinc-500">Business type</span><span className="font-medium capitalize">{seller.business_type}</span></div>
          <div className="flex justify-between"><span className="text-zinc-500">Goals</span><span className="font-medium">{seller.goals || "—"}</span></div>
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
