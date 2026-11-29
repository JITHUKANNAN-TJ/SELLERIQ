import { useEffect } from "react";
import { useSeller } from "../context/SellerContext";
import { Megaphone } from "lucide-react";
import { EmptyState, Loading } from "../components/ui/Loading";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import AgentChat from "../components/AgentChat";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function Marketing() {
  const { seller, dashboard, refreshDashboard, loading, lastAnalysis } = useSeller();
  useEffect(() => { if (seller && !dashboard) refreshDashboard(seller.id); }, [seller]);
  if (!seller) return <EmptyState title="No seller profile" />;
  if (loading && !dashboard) return <Loading />;
  // Marketing data comes from analyze; show listing scores if present in a stored analysis later.
  // For now derive simple listing score heuristic from product names.
  const products = dashboard?.product_profitability || [];
  const listingData = products.map((p: any) => ({
    name: p.product_name,
    score: Math.min(100, 40 + (p.revenue > 1000 ? 20 : 0) + (p.margin_pct > 20 ? 20 : 0) + (p.quantity_sold > 5 ? 20 : 0)),
  }));

  return (
    <div className="space-y-6">
      <AgentHeader icon={<Megaphone size={22} />} title="Marketing Agent" subtitle="Campaigns, listings & conversions" accent="#8b5cf6" soft="#ede9fe" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Listing Quality Scores" subtitle="Heuristic score per product" accent="#8b5cf6" />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={listingData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="score" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Suggested Keywords" subtitle="Improve discoverability" accent="#8b5cf6" />
          <div className="p-4 flex flex-wrap gap-2">
            {["buy online", "best price", "free shipping", "premium quality", "durable", "trending", "new arrival", "limited offer"].map((k) => (
              <span key={k} className="px-3 py-1 rounded-full text-xs bg-marketing-soft text-marketing font-medium">{k}</span>
            ))}
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title="Weak Conversion Products" subtitle="Products needing listing improvements" accent="#8b5cf6" />
        <div className="p-4">
          {products.filter((p: any) => p.quantity_sold < 5).length ? (
            <ul className="space-y-2">
              {products.filter((p: any) => p.quantity_sold < 5).map((p: any, i: number) => (
                <li key={i} className="flex justify-between text-sm border-b border-zinc-100 dark:border-zinc-800 pb-2">
                  <span>{p.product_name}</span>
                  <span className="text-amber-500 font-medium">Qty sold: {p.quantity_sold}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No weak conversion products" />}
        </div>
      </Card>
      <Card>
        <CardHeader title="Web Research" subtitle="Live sources consulted" accent="#8b5cf6" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {lastAnalysis?.agent_results?.marketing?.web_findings?.length ? (
            <ul className="space-y-2">
              {lastAnalysis.agent_results.marketing.web_findings.slice(0, 6).map((w: any, i: number) => (
                <li key={i} className="border-b border-zinc-100 dark:border-zinc-800 pb-2">
                  <div className="font-medium text-xs">{w.title}</div>
                  {w.url && <a href={w.url} target="_blank" rel="noreferrer" className="text-xs text-violet-600 hover:underline break-all">{w.url}</a>}
                </li>
              ))}
            </ul>
          ) : "Run an analysis to see web research."}
        </div>
      </Card>
      <Card>
        <CardHeader title="AI Suggestions" subtitle="From latest analysis" accent="#8b5cf6" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {lastAnalysis?.agent_results?.marketing?.ai_suggestions ? (
            <div className="space-y-3">
              {lastAnalysis.agent_results.marketing.ai_suggestions.listing_improvements?.length > 0 && (
                <div>
                  <div className="font-medium text-xs uppercase text-zinc-500 mb-1">Listing Improvements</div>
                  <ul className="space-y-1">
                    {lastAnalysis.agent_results.marketing.ai_suggestions.listing_improvements.map((li: any, i: number) => (
                      <li key={i}>• {li.product}: {li.suggestion}</li>
                    ))}
                  </ul>
                </div>
              )}
              {lastAnalysis.agent_results.marketing.ai_suggestions.campaign_ideas?.length > 0 && (
                <div>
                  <div className="font-medium text-xs uppercase text-zinc-500 mb-1">Campaign Ideas</div>
                  <ul className="space-y-1">
                    {lastAnalysis.agent_results.marketing.ai_suggestions.campaign_ideas.map((c: string, i: number) => <li key={i}>• {c}</li>)}
                  </ul>
                </div>
              )}
              {lastAnalysis.agent_results.marketing.ai_suggestions.conversion_tips?.length > 0 && (
                <div>
                  <div className="font-medium text-xs uppercase text-zinc-500 mb-1">Conversion Tips</div>
                  <ul className="space-y-1">
                    {lastAnalysis.agent_results.marketing.ai_suggestions.conversion_tips.map((c: string, i: number) => <li key={i}>• {c}</li>)}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            "Run an analysis to get AI marketing suggestions."
          )}
        </div>
      </Card>
      <Card>
        <CardHeader title="Marketing Styles & Channels" subtitle="AI recommended ways to market" accent="#8b5cf6" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {(lastAnalysis?.agent_results?.marketing?.marketing_styles || []).length > 0 ? (
            <ul className="space-y-2">
              {lastAnalysis.agent_results.marketing.marketing_styles.map((m: any, i: number) => (
                <li key={i} className="border-b border-zinc-100 dark:border-zinc-800 pb-2">
                  <div className="font-medium text-xs">{m.style}</div>
                  {m.platform && <div className="text-xs text-zinc-500">{m.platform}</div>}
                  {m.action && <div className="text-xs">{m.action}</div>}
                  {m.expected_impact && <div className="text-xs text-violet-600">Expected impact: {m.expected_impact}</div>}
                </li>
              ))}
            </ul>
          ) : (
            "Run an analysis to get AI marketing styles and channels."
          )}
        </div>
      </Card>
      <Card>
        <CardHeader title="Recommendations" subtitle="Run analysis for AI marketing insights" accent="#8b5cf6" />
        <div className="p-4 text-sm text-zinc-500">Use the "Ask SELLERIQ" page to get marketing-specific findings and recommendations.</div>
      </Card>
      <AgentChat agent="marketing" accent="#8b5cf6" title="Marketing Agent" />
    </div>
  );
}
