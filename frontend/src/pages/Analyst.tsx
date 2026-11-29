import { useEffect } from "react";
import { useSeller } from "../context/SellerContext";
import { Brain } from "lucide-react";
import { EmptyState, Loading } from "../components/ui/Loading";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import AgentChat from "../components/AgentChat";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function Analyst() {
  const { seller, dashboard, refreshDashboard, loading, lastAnalysis } = useSeller();
  useEffect(() => { if (seller && !dashboard) refreshDashboard(seller.id); }, [seller]);
  if (!seller) return <EmptyState title="No seller profile" />;
  if (loading && !dashboard) return <Loading />;
  if (!dashboard) return <EmptyState title="No data" hint="Upload CSVs first." />;

  const s = dashboard.summary || {};
  const inv = dashboard.inventory || {};
  const sent = dashboard.sentiment || {};
  const findings = [
    { agent: "Finance", count: 4 },
    { agent: "Marketing", count: 2 },
    { agent: "Inventory", count: (inv.low_stock?.length || 0) + (inv.slow_moving?.length || 0) },
    { agent: "Customer", count: sent.top_complaints?.length || 0 },
  ];

  const insights: string[] = [];
  if ((s.profit_margin_pct || 0) < 10) insights.push("Net profit margin is low — review pricing and costs.");
  if (dashboard.product_profitability?.some((p: any) => p.margin_pct < 15)) insights.push("Some products have very low margins.");
  if ((sent.negative || 0) > (sent.positive || 0)) insights.push("Negative reviews outweigh positive — investigate quality.");
  if (inv.low_stock?.length) insights.push("Stockout risk on popular items may hurt sales.");
  const insight = insights.length >= 2 ? "Business performance needs attention across multiple areas." : "Business is relatively stable.";

  return (
    <div className="space-y-6">
      <AgentHeader icon={<Brain size={22} />} title="Business Analyst" subtitle="Cross-functional intelligence" accent="#6366f1" soft="#e0e7ff" />
      <Card>
        <CardHeader title="Overall Insight" subtitle={insight} accent="#6366f1" />
        <div className="p-4">
          {insights.length ? (
            <ul className="space-y-2">
              {insights.map((t, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-indigo-500 mt-0.5">•</span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No major issues detected" />}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Findings by Agent" subtitle="Distribution of detected issues" accent="#6366f1" />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={findings}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="agent" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="AI Recommendations" subtitle="From latest analysis" accent="#6366f1" />
          <div className="p-4">
            {lastAnalysis?.agent_results?.analyst?.ai_recommendations?.length ? (
              <ul className="space-y-2">
                {lastAnalysis.agent_results.analyst.ai_recommendations.map((r: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="text-indigo-500 mt-0.5">•</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Run an analysis to get AI recommendations" />
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title="Web Research" subtitle="Live sources consulted" accent="#6366f1" />
          <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
            {lastAnalysis?.agent_results?.analyst?.web_findings?.length ? (
              <ul className="space-y-2">
                {lastAnalysis.agent_results.analyst.web_findings.slice(0, 6).map((w: any, i: number) => (
                  <li key={i} className="border-b border-zinc-100 dark:border-zinc-800 pb-2">
                    <div className="font-medium text-xs">{w.title}</div>
                    {w.url && <a href={w.url} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 hover:underline break-all">{w.url}</a>}
                  </li>
                ))}
              </ul>
            ) : "Run an analysis to see web research."}
          </div>
        </Card>
        <Card>
          <CardHeader title="Financial Health" subtitle="Key metrics" accent="#6366f1" />
          <div className="p-4 space-y-3 text-sm">
            <div className="flex justify-between"><span>Revenue</span><span className="font-medium">₹{s.revenue?.toLocaleString()}</span></div>
            <div className="flex justify-between"><span>Expenses</span><span className="font-medium">₹{s.expenses?.toLocaleString()}</span></div>
            <div className="flex justify-between"><span>Net Profit</span><span className={`font-medium ${s.net_profit >= 0 ? "text-emerald-600" : "text-red-500"}`}>₹{s.net_profit?.toLocaleString()}</span></div>
            <div className="flex justify-between"><span>Margin</span><span className="font-medium">{s.profit_margin_pct}%</span></div>
            <div className="flex justify-between"><span>Low Stock SKUs</span><span className="font-medium">{inv.low_stock?.length || 0}</span></div>
            <div className="flex justify-between"><span>Negative Reviews</span><span className="font-medium">{sent.negative || 0}</span></div>
          </div>
        </Card>
      </div>
      <AgentChat agent="analyst" accent="#6366f1" title="Business Analyst" />
    </div>
  );
}
