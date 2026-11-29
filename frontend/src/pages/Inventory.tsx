import { useEffect } from "react";
import { useSeller } from "../context/SellerContext";
import { Package, AlertTriangle, Timer, Layers } from "lucide-react";
import { EmptyState, Loading } from "../components/ui/Loading";
import KpiCard from "../components/ui/KpiCard";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import AgentChat from "../components/AgentChat";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";

export default function Inventory() {
  const { seller, dashboard, refreshDashboard, loading, lastAnalysis } = useSeller();
  useEffect(() => { if (seller && !dashboard) refreshDashboard(seller.id); }, [seller]);
  if (!seller) return <EmptyState title="No seller profile" />;
  if (loading && !dashboard) return <Loading text="Loading inventory data..." />;
  if (!dashboard) return <EmptyState title="No data" hint="Upload CSVs first." />;

  const inv = dashboard.inventory || { low_stock: [], slow_moving: [] };
  const stockData = [...(inv.low_stock || []), ...(inv.slow_moving || [])].map((it: any) => ({
    name: it.product_name, stock: it.stock, reorder: it.reorder_level || 0,
  }));

  return (
    <div className="space-y-6">
      <AgentHeader icon={<Package size={22} />} title="Inventory Agent" subtitle="Stock, demand & reorder" accent="#0ea5e9" soft="#e0f2fe" />

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
        <KpiCard label="Low Stock Items" value={inv.low_stock?.length || 0} accent="#ef4444" icon={<AlertTriangle size={18} />} />
        <KpiCard label="Slow Moving" value={inv.slow_moving?.length || 0} accent="#f59e0b" icon={<Timer size={18} />} />
        <KpiCard label="Tracked SKUs" value={stockData.length} accent="#0ea5e9" icon={<Layers size={18} />} />
        <KpiCard label="Stock Health" value={inv.low_stock?.length === 0 ? "Good" : "Needs Attention"} accent={inv.low_stock?.length === 0 ? "#10b981" : "#f59e0b"} icon={<Package size={18} />} />
      </div>

      {/* Stock Chart */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
        <CardHeader title="Stock Levels" subtitle="Current stock vs reorder level" accent="#0ea5e9" />
        <div className="p-4 h-72">
          {stockData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.5} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "white", border: "1px solid #e4e4e7", borderRadius: "12px", boxShadow: "0 4px 16px rgba(0,0,0,0.08)" }} />
                <Legend />
                <Bar dataKey="stock" name="Current Stock" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                <Bar dataKey="reorder" name="Reorder Level" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyState title="No inventory data" />}
        </div>
      </Card>

      {/* Low Stock & Slow Moving */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
        <Card>
          <CardHeader title="Low Stock / Stockout Risk" subtitle="Needs reorder review" accent="#0ea5e9" />
          <div className="p-4">
            {inv.low_stock?.length ? (
              <ul className="space-y-2">
                {inv.low_stock.map((it: any, i: number) => (
                  <li key={i} className="flex items-center justify-between text-sm p-3 rounded-xl bg-red-50 dark:bg-red-900/10 hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                      <span className="font-medium">{it.product_name}</span>
                    </div>
                    <span className="text-red-500 font-medium text-xs">Stock {it.stock} · {it.days_left ?? "?"} days</span>
                  </li>
                ))}
              </ul>
            ) : <EmptyState title="No low-stock items" />}
          </div>
        </Card>
        <Card>
          <CardHeader title="Slow Moving" subtitle="Overstocking risk" accent="#0ea5e9" />
          <div className="p-4">
            {inv.slow_moving?.length ? (
              <ul className="space-y-2">
                {inv.slow_moving.map((it: any, i: number) => (
                  <li key={i} className="flex items-center justify-between text-sm p-3 rounded-xl bg-amber-50 dark:bg-amber-900/10 hover:bg-amber-100 dark:hover:bg-amber-900/20 transition-colors">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-amber-500" />
                      <span className="font-medium">{it.product_name}</span>
                    </div>
                    <span className="text-amber-500 font-medium text-xs">Stock {it.stock}</span>
                  </li>
                ))}
              </ul>
            ) : <EmptyState title="No slow-moving items" />}
          </div>
        </Card>
      </div>

      {/* AI Action Plan */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.35s" }}>
        <CardHeader title="AI Action Plan" subtitle="Inventory decisions integrated with AI recommendations" accent="#0ea5e9" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {(lastAnalysis?.agent_results?.inventory?.recommendations || []).length > 0 && (
            <ul className="space-y-2 mb-4">
              {lastAnalysis.agent_results.inventory.recommendations.map((r: string, i: number) => (
                <li key={`r${i}`} className="p-3 rounded-xl bg-sky-50 dark:bg-sky-900/10 text-sky-800 dark:text-sky-300 text-xs">
                  {r}
                </li>
              ))}
            </ul>
          )}
          {(lastAnalysis?.agent_results?.inventory?.reorder_suggestions || []).length > 0 && (
            <ul className="space-y-2">
              {lastAnalysis.agent_results.inventory.reorder_suggestions.map((s: any, i: number) => (
                <li key={`s${i}`} className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                  <span className="font-medium">{s.product_name}</span> → {s.suggested_reorder_qty} units
                  {s.note && <span className="text-amber-600 ml-2">{s.note}</span>}
                </li>
              ))}
            </ul>
          )}
          {(lastAnalysis?.agent_results?.inventory?.recommendations || []).length === 0 && (
            <EmptyState title="No AI action plan yet" hint="Run an analysis to generate an AI inventory action plan." />
          )}
        </div>
      </Card>

      {/* Web Research */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
        <CardHeader title="Web Research" subtitle="Live sources consulted" accent="#0ea5e9" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {lastAnalysis?.agent_results?.inventory?.web_findings?.length ? (
            <ul className="space-y-2">
              {lastAnalysis.agent_results.inventory.web_findings.slice(0, 6).map((w: any, i: number) => (
                <li key={i} className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                  <div className="font-medium text-xs">{w.title}</div>
                  {w.url && <a href={w.url} target="_blank" rel="noreferrer" className="text-xs text-sky-600 hover:underline break-all mt-1 inline-block">{w.url}</a>}
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No web research yet" hint="Run an analysis to see web research." />}
        </div>
      </Card>

      {/* Reorder Suggestions */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.45s" }}>
        <CardHeader title="Reorder Suggestions" subtitle="Recommended reorder quantities" accent="#0ea5e9" />
        <div className="p-4">
          {inv.low_stock?.length ? (
            <ul className="space-y-2">
              {inv.low_stock.map((it: any, i: number) => (
                <li key={i} className="flex items-center justify-between text-sm p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                  <div className="flex items-center gap-2">
                    <Package size={14} className="text-sky-500" />
                    <span className="font-medium">{it.product_name}</span>
                  </div>
                  <span className="text-sky-600 font-medium text-xs">Suggested reorder: {Math.max(10, Math.round((it.avg_daily_sales || 1) * 14))} units</span>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No reorder needed" />}
        </div>
      </Card>

      <AgentChat agent="inventory" accent="#0ea5e9" title="Inventory Agent" />
    </div>
  );
}