import { useEffect } from "react";
import { useSeller } from "../context/SellerContext";
import { Brain, TrendingUp, AlertTriangle, Lightbulb } from "lucide-react";
import { EmptyState, Loading } from "../components/ui/Loading";
import KpiCard from "../components/ui/KpiCard";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import AgentChat from "../components/AgentChat";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";

export default function Analyst() {
  const { seller, dashboard, refreshDashboard, loading, lastAnalysis } = useSeller();
  useEffect(() => { if (seller && !dashboard) refreshDashboard(seller.id); }, [seller]);
  if (!seller) return <EmptyState title="No seller profile" />;
  if (loading && !dashboard) return <Loading text="Loading analyst data..." />;
  if (!dashboard) return <EmptyState title="No data" hint="Upload CSVs first." />;

  const s = dashboard.summary || {};
  const inv = dashboard.inventory || {};
  const sent = dashboard.sentiment || {};
  const findings = [
    { agent: "Finance", count: 4, fill: "#10b981" },
    { agent: "Marketing", count: 2, fill: "#8b5cf6" },
    { agent: "Inventory", count: (inv.low_stock?.length || 0) + (inv.slow_moving?.length || 0), fill: "#0ea5e9" },
    { agent: "Customer", count: sent.top_complaints?.length || 0, fill: "#f59e0b" },
  ];

  const insights: string[] = [];
  if ((s.profit_margin_pct || 0) < 10) insights.push("Net profit margin is low — review pricing and costs.");
  if ((dashboard.product_profitability || []).filter((p: any) => p.product_name && (p.revenue > 0 || p.profit > 0)).some((p: any) => p.margin_pct < 15)) insights.push("Some products have very low margins.");
  if ((sent.negative || 0) > (sent.positive || 0)) insights.push("Negative reviews outweigh positive — investigate quality.");
  if (inv.low_stock?.length) insights.push("Stockout risk on popular items may hurt sales.");
  const insight = insights.length >= 2 ? "Business performance needs attention across multiple areas." : "Business is relatively stable.";

  const riskScore = Math.min(100, insights.length * 25);

  return (
    <div className="space-y-6">
      <AgentHeader icon={<Brain size={22} />} title="Business Analyst" subtitle="Cross-functional intelligence" accent="#6366f1" soft="#e0e7ff" />

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
        <KpiCard label="Risk Score" value={`${riskScore}/100`} accent={riskScore > 50 ? "#ef4444" : riskScore > 25 ? "#f59e0b" : "#10b981"} icon={<AlertTriangle size={18} />} />
        <KpiCard label="Insights" value={insights.length} accent="#6366f1" icon={<Lightbulb size={18} />} />
        <KpiCard label="Agents Active" value={findings.filter(f => f.count > 0).length} accent="#8b5cf6" icon={<Brain size={18} />} />
        <KpiCard label="Margin" value={`${s.profit_margin_pct}%`} accent={s.net_profit >= 0 ? "#10b981" : "#ef4444"} icon={<TrendingUp size={18} />} />
      </div>

      {/* Overall Insight */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
        <CardHeader title="Overall Insight" subtitle={insight} accent="#6366f1" />
        <div className="p-5">
          {insights.length ? (
            <ul className="space-y-3">
              {insights.map((t, i) => (
                <li key={i} className="flex items-start gap-3 p-4 rounded-xl bg-indigo-50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-800/30">
                  <div className="h-8 w-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
                    <Lightbulb size={16} className="text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-indigo-900 dark:text-indigo-200">{t}</div>
                    <div className="text-xs text-indigo-600 dark:text-indigo-400 mt-0.5">Action required</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-800/30">
              <div className="h-8 w-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                <TrendingUp size={16} className="text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <div className="text-sm font-medium text-emerald-900 dark:text-emerald-200">No major issues detected</div>
                <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">Business is performing well</div>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Charts & Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
        <Card>
          <CardHeader title="Findings by Agent" subtitle="Distribution of detected issues" accent="#6366f1" />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={findings}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.5} />
                <XAxis dataKey="agent" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "white", border: "1px solid #e4e4e7", borderRadius: "12px", boxShadow: "0 4px 16px rgba(0,0,0,0.08)" }} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {findings.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="AI Recommendations" subtitle="From latest analysis" accent="#6366f1" />
          <div className="p-5">
            {lastAnalysis?.agent_results?.analyst?.ai_recommendations?.length ? (
              <ul className="space-y-2">
                {lastAnalysis.agent_results.analyst.ai_recommendations.map((r: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                    <span className="text-indigo-500 mt-0.5">•</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No AI recommendations yet" hint="Run an analysis to get AI recommendations." />
            )}
          </div>
        </Card>
      </div>

      {/* Web Research & Financial Health */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in-up" style={{ animationDelay: "0.35s" }}>
        <Card>
          <CardHeader title="Web Research" subtitle="Live sources consulted" accent="#6366f1" />
          <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
            {lastAnalysis?.agent_results?.analyst?.web_findings?.length ? (
              <ul className="space-y-2">
                {lastAnalysis.agent_results.analyst.web_findings.slice(0, 6).map((w: any, i: number) => (
                  <li key={i} className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                    <div className="font-medium text-xs">{w.title}</div>
                    {w.url && <a href={w.url} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 hover:underline break-all mt-1 inline-block">{w.url}</a>}
                  </li>
                ))}
              </ul>
            ) : <EmptyState title="No web research yet" hint="Run an analysis to see web research." />}
          </div>
        </Card>
        <Card>
          <CardHeader title="Financial Health" subtitle="Key metrics" accent="#6366f1" />
          <div className="p-5 space-y-3 text-sm">
            <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50">
              <span className="text-zinc-500">Revenue</span>
              <span className="font-semibold">₹{s.revenue?.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50">
              <span className="text-zinc-500">Expenses</span>
              <span className="font-semibold">₹{s.expenses?.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50">
              <span className="text-zinc-500">Net Profit</span>
              <span className={`font-semibold ${s.net_profit >= 0 ? "text-emerald-600" : "text-red-500"}`}>₹{s.net_profit?.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50">
              <span className="text-zinc-500">Margin</span>
              <span className="font-semibold">{s.profit_margin_pct}%</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50">
              <span className="text-zinc-500">Low Stock SKUs</span>
              <span className={`font-semibold ${inv.low_stock?.length > 0 ? "text-red-500" : "text-emerald-600"}`}>{inv.low_stock?.length || 0}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50">
              <span className="text-zinc-500">Negative Reviews</span>
              <span className={`font-semibold ${sent.negative > 0 ? "text-amber-600" : "text-emerald-600"}`}>{sent.negative || 0}</span>
            </div>
          </div>
        </Card>
      </div>

      <AgentChat agent="analyst" accent="#6366f1" title="Business Analyst" />
    </div>
  );
}