import { useEffect } from "react";
import { useSeller } from "../context/SellerContext";
import { Megaphone, Search, TrendingUp, AlertTriangle } from "lucide-react";
import { EmptyState, Loading } from "../components/ui/Loading";
import KpiCard from "../components/ui/KpiCard";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import AgentChat from "../components/AgentChat";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function Marketing() {
  const { seller, dashboard, refreshDashboard, loading, lastAnalysis } = useSeller();
  useEffect(() => { if (seller && !dashboard) refreshDashboard(seller.id); }, [seller]);
  if (!seller) return <EmptyState title="No seller profile" />;
  if (loading && !dashboard) return <Loading text="Loading marketing data..." />;

  const products = (dashboard?.product_profitability || []).filter((p: any) => p.product_name && (p.revenue > 0 || p.profit > 0 || p.quantity_sold > 0));
  const listingData = products.map((p: any) => ({
    name: p.product_name,
    score: Math.min(100, 40 + (p.revenue > 1000 ? 20 : 0) + (p.margin_pct > 20 ? 20 : 0) + (p.quantity_sold > 5 ? 20 : 0)),
  }));
  const avgScore = listingData.length ? Math.round(listingData.reduce((a: number, b: any) => a + b.score, 0) / listingData.length) : 0;
  const weakProducts = products.filter((p: any) => p.quantity_sold < 5);

  return (
    <div className="space-y-6">
      <AgentHeader icon={<Megaphone size={22} />} title="Marketing Agent" subtitle="Campaigns, listings & conversions" accent="#8b5cf6" soft="#ede9fe" />

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
        <KpiCard label="Avg Listing Score" value={`${avgScore}/100`} accent="#8b5cf6" icon={<TrendingUp size={18} />} />
        <KpiCard label="Products Tracked" value={products.length} accent="#6366f1" icon={<Search size={18} />} />
        <KpiCard label="Weak Listings" value={weakProducts.length} accent={weakProducts.length > 0 ? "#ef4444" : "#10b981"} icon={<AlertTriangle size={18} />} />
        <KpiCard label="Keywords" value={8} accent="#0ea5e9" icon={<Megaphone size={18} />} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
        <Card>
          <CardHeader title="Listing Quality Scores" subtitle="Heuristic score per product" accent="#8b5cf6" />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={listingData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.5} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "white", border: "1px solid #e4e4e7", borderRadius: "12px", boxShadow: "0 4px 16px rgba(0,0,0,0.08)" }} />
                <Bar dataKey="score" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Suggested Keywords" subtitle="Improve discoverability" accent="#8b5cf6" />
          <div className="p-5 flex flex-wrap gap-2">
            {["buy online", "best price", "free shipping", "premium quality", "durable", "trending", "new arrival", "limited offer"].map((k) => (
              <span key={k} className="px-4 py-2 rounded-xl text-xs font-medium bg-marketing-soft dark:bg-marketing/15 text-marketing dark:text-marketing border border-marketing-border/50 dark:border-marketing/20 hover:bg-marketing/20 transition-colors cursor-default">
                {k}
              </span>
            ))}
          </div>
        </Card>
      </div>

      {/* Weak Conversion Products */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
        <CardHeader title="Weak Conversion Products" subtitle="Products needing listing improvements" accent="#8b5cf6" />
        <div className="p-4">
          {weakProducts.length ? (
            <ul className="space-y-2">
              {weakProducts.map((p: any, i: number) => (
                <li key={i} className="flex items-center justify-between text-sm p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-amber-500" />
                    <span className="font-medium">{p.product_name}</span>
                  </div>
                  <span className="text-amber-500 font-medium text-xs">Qty sold: {p.quantity_sold}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No weak conversion products" />}
        </div>
      </Card>

      {/* Web Research */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.35s" }}>
        <CardHeader title="Web Research" subtitle="Live sources consulted" accent="#8b5cf6" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {lastAnalysis?.agent_results?.marketing?.web_findings?.length ? (
            <ul className="space-y-2">
              {lastAnalysis.agent_results.marketing.web_findings.slice(0, 6).map((w: any, i: number) => (
                <li key={i} className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                  <div className="font-medium text-xs">{w.title}</div>
                  {w.url && <a href={w.url} target="_blank" rel="noreferrer" className="text-xs text-violet-600 hover:underline break-all mt-1 inline-block">{w.url}</a>}
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No web research yet" hint="Run an analysis to see web research." />}
        </div>
      </Card>

      {/* AI Suggestions */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
        <CardHeader title="AI Suggestions" subtitle="From latest analysis" accent="#8b5cf6" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {lastAnalysis?.agent_results?.marketing?.ai_suggestions ? (
            <div className="space-y-4">
              {lastAnalysis.agent_results.marketing.ai_suggestions.listing_improvements?.length > 0 && (
                <div>
                  <div className="font-medium text-xs uppercase text-zinc-500 mb-2 flex items-center gap-1.5">
                    <TrendingUp size={12} /> Listing Improvements
                  </div>
                  <ul className="space-y-1.5">
                    {lastAnalysis.agent_results.marketing.ai_suggestions.listing_improvements.map((li: any, i: number) => (
                      <li key={i} className="p-2.5 rounded-lg bg-violet-50 dark:bg-violet-900/10 text-violet-800 dark:text-violet-300 text-xs">
                        <span className="font-medium">{li.product}:</span> {li.suggestion}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {lastAnalysis.agent_results.marketing.ai_suggestions.campaign_ideas?.length > 0 && (
                <div>
                  <div className="font-medium text-xs uppercase text-zinc-500 mb-2 flex items-center gap-1.5">
                    <Megaphone size={12} /> Campaign Ideas
                  </div>
                  <ul className="space-y-1.5">
                    {lastAnalysis.agent_results.marketing.ai_suggestions.campaign_ideas.map((c: string, i: number) => (
                      <li key={i} className="p-2.5 rounded-lg bg-violet-50 dark:bg-violet-900/10 text-violet-800 dark:text-violet-300 text-xs">
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {lastAnalysis.agent_results.marketing.ai_suggestions.conversion_tips?.length > 0 && (
                <div>
                  <div className="font-medium text-xs uppercase text-zinc-500 mb-2 flex items-center gap-1.5">
                    <Search size={12} /> Conversion Tips
                  </div>
                  <ul className="space-y-1.5">
                    {lastAnalysis.agent_results.marketing.ai_suggestions.conversion_tips.map((c: string, i: number) => (
                      <li key={i} className="p-2.5 rounded-lg bg-violet-50 dark:bg-violet-900/10 text-violet-800 dark:text-violet-300 text-xs">
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <EmptyState title="No AI suggestions yet" hint="Run an analysis to get AI marketing suggestions." />
          )}
        </div>
      </Card>

      {/* Marketing Styles */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.45s" }}>
        <CardHeader title="Marketing Styles & Channels" subtitle="AI recommended ways to market" accent="#8b5cf6" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {(lastAnalysis?.agent_results?.marketing?.marketing_styles || []).length > 0 ? (
            <ul className="space-y-2">
              {lastAnalysis.agent_results.marketing.marketing_styles.map((m: any, i: number) => (
                <li key={i} className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                  <div className="font-medium text-xs">{m.style}</div>
                  {m.platform && <div className="text-xs text-zinc-500 mt-1">Platform: {m.platform}</div>}
                  {m.action && <div className="text-xs mt-1">{m.action}</div>}
                  {m.expected_impact && <div className="text-xs text-violet-600 mt-1 font-medium">Expected impact: {m.expected_impact}</div>}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No marketing styles yet" hint="Run an analysis to get AI marketing styles and channels." />
          )}
        </div>
      </Card>

      <AgentChat agent="marketing" accent="#8b5cf6" title="Marketing Agent" />
    </div>
  );
}