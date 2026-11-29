import { useEffect } from "react";
import { useSeller } from "../context/SellerContext";
import { MessageSquare } from "lucide-react";
import { EmptyState, Loading } from "../components/ui/Loading";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import AgentChat from "../components/AgentChat";
import KpiCard from "../components/ui/KpiCard";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";

export default function Customer() {
  const { seller, dashboard, refreshDashboard, loading, lastAnalysis } = useSeller();
  useEffect(() => { if (seller && !dashboard) refreshDashboard(seller.id); }, [seller]);
  if (!seller) return <EmptyState title="No seller profile" />;
  if (loading && !dashboard) return <Loading />;
  if (!dashboard) return <EmptyState title="No data" hint="Upload CSVs first." />;

  const sent = dashboard.sentiment || {};
  const complaints = sent.top_complaints || [];

  return (
    <div className="space-y-6">
      <AgentHeader icon={<MessageSquare size={22} />} title="Customer Agent" subtitle="Reviews, sentiment & returns" accent="#f59e0b" soft="#fef3c7" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Total Reviews" value={sent.total_reviews || 0} accent="#f59e0b" />
        <KpiCard label="Avg Rating" value={sent.avg_rating ?? "—"} accent="#f59e0b" />
        <KpiCard label="Positive" value={sent.positive || 0} accent="#10b981" />
        <KpiCard label="Negative" value={sent.negative || 0} accent="#ef4444" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Sentiment Distribution" subtitle="Review sentiment breakdown" accent="#f59e0b" />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={[{ name: "Positive", value: sent.positive || 0 }, { name: "Negative", value: sent.negative || 0 }, { name: "Neutral", value: sent.neutral || 0 }]} dataKey="value" nameKey="name" outerRadius={90} label>
                  <Cell fill="#10b981" />
                  <Cell fill="#ef4444" />
                  <Cell fill="#94a3b8" />
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Top Complaint Topics" subtitle="Recurring issues" accent="#f59e0b" />
          <div className="p-4 h-72">
            {complaints.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={complaints.map((c: any) => ({ name: c.topic, count: c.count }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState title="No complaints detected" />}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="AI Insights" subtitle="From latest analysis" accent="#f59e0b" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {lastAnalysis?.agent_results?.customer?.sentiment?.ai_summary || "Run an analysis to get AI customer insights."}
          {lastAnalysis?.agent_results?.customer?.sentiment?.ai_recommendations?.length > 0 && (
            <ul className="mt-2 space-y-1">
              {lastAnalysis.agent_results.customer.sentiment.ai_recommendations.map((r: string, i: number) => <li key={i}>• {r}</li>)}
            </ul>
          )}
        </div>
      </Card>
      <Card>
        <CardHeader title="Web Research" subtitle="Live sources consulted" accent="#f59e0b" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {lastAnalysis?.agent_results?.customer?.web_findings?.length ? (
            <ul className="space-y-2">
              {lastAnalysis.agent_results.customer.web_findings.slice(0, 6).map((w: any, i: number) => (
                <li key={i} className="border-b border-zinc-100 dark:border-zinc-800 pb-2">
                  <div className="font-medium text-xs">{w.title}</div>
                  {w.url && <a href={w.url} target="_blank" rel="noreferrer" className="text-xs text-amber-600 hover:underline break-all">{w.url}</a>}
                </li>
              ))}
            </ul>
          ) : "Run an analysis to see web research."}
        </div>
      </Card>
      <Card>
        <CardHeader title="Complaint Summary" subtitle="Actionable customer insights" accent="#f59e0b" />
        <div className="p-4">
          {complaints.length ? (
            <ul className="space-y-2">
              {complaints.map((c: any, i: number) => (
                <li key={i} className="flex justify-between text-sm border-b border-zinc-100 dark:border-zinc-800 pb-2">
                  <span className="capitalize font-medium">{c.topic}</span>
                  <span className="text-amber-600 font-medium">{c.count} mentions</span>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No recurring complaints" />}
        </div>
      </Card>
      <AgentChat agent="customer" accent="#f59e0b" title="Customer Agent" />
    </div>
  );
}
