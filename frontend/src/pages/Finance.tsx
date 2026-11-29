import { useEffect } from "react";
import { useSeller } from "../context/SellerContext";
import { DollarSign, TrendingUp, TrendingDown, Percent } from "lucide-react";
import { EmptyState, Loading } from "../components/ui/Loading";
import KpiCard from "../components/ui/KpiCard";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import AgentChat from "../components/AgentChat";
import { XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar, PieChart, Pie, Cell, Legend } from "recharts";

const money = (n: any) => (typeof n === "number" ? n.toLocaleString() : n);

export default function Finance() {
  const { seller, dashboard, refreshDashboard, loading, lastAnalysis } = useSeller();
  useEffect(() => { if (seller && !dashboard) refreshDashboard(seller.id); }, [seller]);
  if (!seller) return <EmptyState title="No seller profile" />;
  if (loading && !dashboard) return <Loading text="Loading finance data..." />;
  if (!dashboard) return <EmptyState title="No data" hint="Upload CSVs first." />;

  const s = dashboard.summary || {};
  const products = (dashboard.product_profitability || []).filter((p: any) => p.product_name && (p.revenue > 0 || p.profit > 0 || p.quantity_sold > 0));
  const expenses = dashboard.expense_breakdown || {};
  const expenseData = Object.entries(expenses).map(([k, v]) => ({ name: k, value: v as number }));
  const COLORS = ["#10b981", "#059669", "#34d399", "#6ee7b7", "#047857", "#a7f3d0"];

  return (
    <div className="space-y-6">
      <AgentHeader icon={<DollarSign size={22} />} title="Finance Agent" subtitle="Profit, costs & margins" accent="#10b981" soft="#d1fae5" />

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
        <KpiCard label="Revenue" value={`₹${money(s.revenue)}`} accent="#10b981" icon={<DollarSign size={18} />} />
        <KpiCard label="Expenses" value={`₹${money(s.expenses)}`} accent="#ef4444" icon={<TrendingDown size={18} />} />
        <KpiCard label="Net Profit" value={`₹${money(s.net_profit)}`} accent={s.net_profit >= 0 ? "#10b981" : "#ef4444"} icon={<TrendingUp size={18} />} trend={s.net_profit >= 0 ? "up" : "down"} />
        <KpiCard label="Margin %" value={`${s.profit_margin_pct}%`} accent="#6366f1" icon={<Percent size={18} />} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
        <Card>
          <CardHeader title="Product Profitability" subtitle="Profit by product" accent="#10b981" />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={products}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.5} />
                <XAxis dataKey="product_name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "white", border: "1px solid #e4e4e7", borderRadius: "12px", boxShadow: "0 4px 16px rgba(0,0,0,0.08)" }} />
                <Bar dataKey="profit" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="revenue" fill="#6ee7b7" radius={[6, 6, 0, 0]} />
                <Legend />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Expense Breakdown" subtitle="Cost distribution" accent="#10b981" />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={expenseData} dataKey="value" nameKey="name" outerRadius={90} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                  {expenseData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="none" />)}
                </Pie>
                <Tooltip contentStyle={{ background: "white", border: "1px solid #e4e4e7", borderRadius: "12px", boxShadow: "0 4px 16px rgba(0,0,0,0.08)" }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Web Research */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
        <CardHeader title="Web Research" subtitle="Live sources consulted" accent="#10b981" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {lastAnalysis?.agent_results?.finance?.web_findings?.length ? (
            <ul className="space-y-2">
              {lastAnalysis.agent_results.finance.web_findings.slice(0, 6).map((w: any, i: number) => (
                <li key={i} className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                  <div className="font-medium text-xs">{w.title}</div>
                  {w.snippet && <div className="text-xs text-zinc-500 mt-1">{w.snippet.slice(0, 120)}...</div>}
                  {w.url && <a href={w.url} target="_blank" rel="noreferrer" className="text-xs text-emerald-600 hover:underline break-all mt-1 inline-block">{w.url}</a>}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No web research yet" hint="Run an analysis to see web research." />
          )}
        </div>
      </Card>

      {/* AI Narrative */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.35s" }}>
        <CardHeader title="AI Narrative" subtitle="From latest analysis" accent="#10b981" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
          {lastAnalysis?.agent_results?.finance?.ai_narrative || "Run an analysis on 'Ask SELLERIQ' to generate an AI narrative."}
          {lastAnalysis?.agent_results?.finance?.findings?.filter((f: string) => f.startsWith("AI suggestion:")).length > 0 && (
            <ul className="mt-3 space-y-2">
              {lastAnalysis.agent_results.finance.findings.filter((f: string) => f.startsWith("AI suggestion:")).map((f: string, i: number) => (
                <li key={i} className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/10 text-emerald-800 dark:text-emerald-300">
                  <span className="text-emerald-500">•</span>
                  <span>{f.replace("AI suggestion: ", "")}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      {/* Product Margin Table */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
        <CardHeader title="Product Margin Table" subtitle="Detailed profitability" accent="#10b981" />
        <div className="p-4 overflow-x-auto scrollbar-thin">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-zinc-500 border-b border-zinc-200 dark:border-zinc-700">
                <th className="py-3 pr-4 font-medium">Product</th>
                <th className="py-3 pr-4 font-medium">Qty</th>
                <th className="py-3 pr-4 font-medium">Revenue</th>
                <th className="py-3 pr-4 font-medium">Cost</th>
                <th className="py-3 pr-4 font-medium">Profit</th>
                <th className="py-3 font-medium">Margin %</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p: any, i: number) => (
                <tr key={i} className="border-b border-zinc-50 dark:border-zinc-800/50 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors">
                  <td className="py-3 pr-4 font-medium">{p.product_name}</td>
                  <td className="py-3 pr-4">{p.quantity_sold}</td>
                  <td className="py-3 pr-4">₹{money(p.revenue)}</td>
                  <td className="py-3 pr-4">₹{money(p.cost)}</td>
                  <td className={`py-3 pr-4 font-medium ${p.profit >= 0 ? "text-emerald-600" : "text-red-500"}`}>₹{money(p.profit)}</td>
                  <td className="py-3">
                    <span className={`px-2 py-1 rounded-lg text-xs font-medium ${p.margin_pct >= 20 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : p.margin_pct >= 10 ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"}`}>
                      {p.margin_pct}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <AgentChat agent="finance" accent="#10b981" title="Finance Agent" />
    </div>
  );
}