import { useEffect } from "react";
import { useSeller } from "../context/SellerContext";
import { Package } from "lucide-react";
import { EmptyState, Loading } from "../components/ui/Loading";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import AgentChat from "../components/AgentChat";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function Inventory() {
  const { seller, dashboard, refreshDashboard, loading, lastAnalysis } = useSeller();
  useEffect(() => { if (seller && !dashboard) refreshDashboard(seller.id); }, [seller]);
  if (!seller) return <EmptyState title="No seller profile" />;
  if (loading && !dashboard) return <Loading />;
  if (!dashboard) return <EmptyState title="No data" hint="Upload CSVs first." />;

  const inv = dashboard.inventory || { low_stock: [], slow_moving: [] };
  // Reconstruct stock bars from low_stock + slow_moving (best effort)
  const stockData = [...(inv.low_stock || []), ...(inv.slow_moving || [])].map((it: any) => ({
    name: it.product_name, stock: it.stock, reorder: it.reorder_level || 0,
  }));

  return (
    <div className="space-y-6">
      <AgentHeader icon={<Package size={22} />} title="Inventory Agent" subtitle="Stock, demand & reorder" accent="#0ea5e9" soft="#e0f2fe" />
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-soft border border-zinc-200 dark:border-zinc-800 p-5">
          <div className="text-xs uppercase text-zinc-500">Low Stock Items</div>
          <div className="text-2xl font-bold text-red-500 mt-1">{inv.low_stock?.length || 0}</div>
        </div>
        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-soft border border-zinc-200 dark:border-zinc-800 p-5">
          <div className="text-xs uppercase text-zinc-500">Slow Moving</div>
          <div className="text-2xl font-bold text-amber-500 mt-1">{inv.slow_moving?.length || 0}</div>
        </div>
        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-soft border border-zinc-200 dark:border-zinc-800 p-5">
          <div className="text-xs uppercase text-zinc-500">Tracked SKUs</div>
          <div className="text-2xl font-bold text-sky-500 mt-1">{stockData.length}</div>
        </div>
      </div>

      <Card>
        <CardHeader title="Stock Levels" subtitle="Current stock vs reorder level" accent="#0ea5e9" />
        <div className="p-4 h-72">
          {stockData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="stock" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                <Bar dataKey="reorder" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyState title="No inventory data" />}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Low Stock / Stockout Risk" subtitle="Needs reorder review" accent="#0ea5e9" />
          <div className="p-4">
            {inv.low_stock?.length ? (
              <ul className="space-y-2">
                {inv.low_stock.map((it: any, i: number) => (
                  <li key={i} className="flex justify-between text-sm border-b border-zinc-100 dark:border-zinc-800 pb-2">
                    <span>{it.product_name}</span>
                    <span className="text-red-500 font-medium">Stock {it.stock} · {it.days_left ?? "?"} days</span>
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
                  <li key={i} className="flex justify-between text-sm border-b border-zinc-100 dark:border-zinc-800 pb-2">
                    <span>{it.product_name}</span>
                    <span className="text-amber-500 font-medium">Stock {it.stock}</span>
                  </li>
                ))}
              </ul>
            ) : <EmptyState title="No slow-moving items" />}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="AI Action Plan" subtitle="Inventory decisions integrated with AI recommendations" accent="#0ea5e9" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {(lastAnalysis?.agent_results?.inventory?.recommendations || []).length > 0 && (
            <ul className="space-y-2 mb-3">
              {lastAnalysis.agent_results.inventory.recommendations.map((r: string, i: number) => (
                <li key={`r${i}`} className="border-b border-zinc-100 dark:border-zinc-800 pb-2">- {r}</li>
              ))}
            </ul>
          )}
          {(lastAnalysis?.agent_results?.inventory?.reorder_suggestions || []).length > 0 && (
            <ul className="space-y-2">
              {lastAnalysis.agent_results.inventory.reorder_suggestions.map((s: any, i: number) => (
                <li key={`s${i}`} className="border-b border-zinc-100 dark:border-zinc-800 pb-2">
                  Reorder <span className="font-medium">{s.product_name}</span> → {s.suggested_reorder_qty} units
                  {s.note ? <span className="text-amber-600"> {s.note}</span> : null}
                </li>
              ))}
            </ul>
          )}
          {(lastAnalysis?.agent_results?.inventory?.recommendations || []).length === 0 && (
            <p>Run an analysis to generate an AI inventory action plan.</p>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title="Web Research" subtitle="Live sources consulted" accent="#0ea5e9" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {lastAnalysis?.agent_results?.inventory?.web_findings?.length ? (
            <ul className="space-y-2">
              {lastAnalysis.agent_results.inventory.web_findings.slice(0, 6).map((w: any, i: number) => (
                <li key={i} className="border-b border-zinc-100 dark:border-zinc-800 pb-2">
                  <div className="font-medium text-xs">{w.title}</div>
                  {w.url && <a href={w.url} target="_blank" rel="noreferrer" className="text-xs text-sky-600 hover:underline break-all">{w.url}</a>}
                </li>
              ))}
            </ul>
          ) : "Run an analysis to see web research."}
        </div>
      </Card>
      <Card>
        <CardHeader title="Reorder Suggestions" subtitle="Recommended reorder quantities" accent="#0ea5e9" />
        <div className="p-4">
          {inv.low_stock?.length ? (
            <ul className="space-y-2">
              {inv.low_stock.map((it: any, i: number) => (
                <li key={i} className="flex justify-between text-sm border-b border-zinc-100 dark:border-zinc-800 pb-2">
                  <span>{it.product_name}</span>
                  <span className="text-sky-600 font-medium">Suggested reorder: {Math.max(10, Math.round((it.avg_daily_sales || 1) * 14))} units</span>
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
