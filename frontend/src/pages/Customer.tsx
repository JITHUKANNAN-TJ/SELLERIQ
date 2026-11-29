import { useEffect } from "react";
import { useSeller } from "../context/SellerContext";
import { MessageSquare, Star, ThumbsUp, ThumbsDown } from "lucide-react";
import { EmptyState, Loading } from "../components/ui/Loading";
import KpiCard from "../components/ui/KpiCard";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import AgentChat from "../components/AgentChat";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";

export default function Customer() {
  const { seller, dashboard, refreshDashboard, loading, lastAnalysis } = useSeller();
  useEffect(() => { if (seller && !dashboard) refreshDashboard(seller.id); }, [seller]);
  if (!seller) return <EmptyState title="No seller profile" />;
  if (loading && !dashboard) return <Loading text="Loading customer data..." />;
  if (!dashboard) return <EmptyState title="No data" hint="Upload CSVs first." />;

  const sent = dashboard.sentiment || {};
  const complaints = sent.top_complaints || [];

  return (
    <div className="space-y-6">
      <AgentHeader icon={<MessageSquare size={22} />} title="Customer Agent" subtitle="Reviews, sentiment & returns" accent="#f59e0b" soft="#fef3c7" />

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
        <KpiCard label="Total Reviews" value={sent.total_reviews || 0} accent="#f59e0b" icon={<MessageSquare size={18} />} />
        <KpiCard label="Avg Rating" value={sent.avg_rating ?? "—"} accent="#f59e0b" icon={<Star size={18} />} />
        <KpiCard label="Positive" value={sent.positive || 0} accent="#10b981" icon={<ThumbsUp size={18} />} trend="up" />
        <KpiCard label="Negative" value={sent.negative || 0} accent="#ef4444" icon={<ThumbsDown size={18} />} trend={sent.negative > 0 ? "down" : "flat"} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
        <Card>
          <CardHeader title="Sentiment Distribution" subtitle="Review sentiment breakdown" accent="#f59e0b" />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={[{ name: "Positive", value: sent.positive || 0 }, { name: "Negative", value: sent.negative || 0 }, { name: "Neutral", value: sent.neutral || 0 }]} dataKey="value" nameKey="name" outerRadius={90} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                  <Cell fill="#10b981" />
                  <Cell fill="#ef4444" />
                  <Cell fill="#94a3b8" />
                </Pie>
                <Tooltip contentStyle={{ background: "white", border: "1px solid #e4e4e7", borderRadius: "12px", boxShadow: "0 4px 16px rgba(0,0,0,0.08)" }} />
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
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.5} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "white", border: "1px solid #e4e4e7", borderRadius: "12px", boxShadow: "0 4px 16px rgba(0,0,0,0.08)" }} />
                  <Bar dataKey="count" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState title="No complaints detected" />}
          </div>
        </Card>
      </div>

      {/* AI Insights */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
        <CardHeader title="AI Insights" subtitle="From latest analysis" accent="#f59e0b" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
          {lastAnalysis?.agent_results?.customer?.sentiment?.ai_summary || "Run an analysis to get AI customer insights."}
          {lastAnalysis?.agent_results?.customer?.sentiment?.ai_recommendations?.length > 0 && (
            <ul className="mt-3 space-y-2">
              {lastAnalysis.agent_results.customer.sentiment.ai_recommendations.map((r: string, i: number) => (
                <li key={i} className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/10 text-amber-800 dark:text-amber-300 text-xs">
                  {r}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      {/* Web Research */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.35s" }}>
        <CardHeader title="Web Research" subtitle="Live sources consulted" accent="#f59e0b" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {lastAnalysis?.agent_results?.customer?.web_findings?.length ? (
            <ul className="space-y-2">
              {lastAnalysis.agent_results.customer.web_findings.slice(0, 6).map((w: any, i: number) => (
                <li key={i} className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                  <div className="font-medium text-xs">{w.title}</div>
                  {w.url && <a href={w.url} target="_blank" rel="noreferrer" className="text-xs text-amber-600 hover:underline break-all mt-1 inline-block">{w.url}</a>}
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No web research yet" hint="Run an analysis to see web research." />}
        </div>
      </Card>

      {/* Complaint Summary */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
        <CardHeader title="Complaint Summary" subtitle="Actionable customer insights" accent="#f59e0b" />
        <div className="p-4">
          {complaints.length ? (
            <ul className="space-y-2">
              {complaints.map((c: any, i: number) => (
                <li key={i} className="flex items-center justify-between text-sm p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-amber-500" />
                    <span className="capitalize font-medium">{c.topic}</span>
                  </div>
                  <span className="text-amber-600 font-medium text-xs">{c.count} mentions</span>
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