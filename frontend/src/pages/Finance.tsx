import { useEffect } from "react";
import { useSeller } from "../context/SellerContext";
import { DollarSign } from "lucide-react";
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
  if (loading && !dashboard) return <Loading />;
  if (!dashboard) return <EmptyState title="No data" hint="Upload CSVs first." />;

  const s = dashboard.summary || {};
  const products = dashboard.product_profitability || [];
  const expenses = dashboard.expense_breakdown || {};
  const expenseData = Object.entries(expenses).map(([k, v]) => ({ name: k, value: v as number }));
  const COLORS = ["#10b981", "#059669", "#34d399", "#6ee7b7", "#047857", "#a7f3d0"];

  return (
    <div className="space-y-6">
      <AgentHeader icon={<DollarSign size={22} />} title="Finance Agent" subtitle="Profit, costs & margins" accent="#10b981" soft="#d1fae5" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Revenue" value={`₹${money(s.revenue)}`} accent="#10b981" />
        <KpiCard label="Expenses" value={`₹${money(s.expenses)}`} accent="#ef4444" />
        <KpiCard label="Net Profit" value={`₹${money(s.net_profit)}`} accent={s.net_profit >= 0 ? "#10b981" : "#ef4444"} />
        <KpiCard label="Margin %" value={`${s.profit_margin_pct}%`} accent="#6366f1" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Product Profitability" subtitle="Profit by product" accent="#10b981" />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={products}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="product_name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="profit" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="revenue" fill="#6ee7b7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Expense Breakdown" subtitle="Cost distribution" accent="#10b981" />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={expenseData} dataKey="value" nameKey="name" outerRadius={90} label>
                  {expenseData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip /><Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Web Research" subtitle="Live sources consulted" accent="#10b981" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {lastAnalysis?.agent_results?.finance?.web_findings?.length ? (
            <ul className="space-y-2">
              {lastAnalysis.agent_results.finance.web_findings.slice(0, 6).map((w: any, i: number) => (
                <li key={i} className="border-b border-zinc-100 dark:border-zinc-800 pb-2">
                  <div className="font-medium text-xs">{w.title}</div>
                  {w.snippet && <div className="text-xs text-zinc-500">{w.snippet.slice(0, 120)}...</div>}
                  {w.url && <a href={w.url} target="_blank" rel="noreferrer" className="text-xs text-emerald-600 hover:underline break-all">{w.url}</a>}
                </li>
              ))}
            </ul>
          ) : (
            "Run an analysis to see web research."
          )}
        </div>
      </Card>
      <Card>
        <CardHeader title="AI Narrative" subtitle="From latest analysis" accent="#10b981" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {lastAnalysis?.agent_results?.finance?.ai_narrative || "Run an analysis on 'Ask SELLERIQ' to generate an AI narrative."}
          {lastAnalysis?.agent_results?.finance?.findings?.filter((f: string) => f.startsWith("AI suggestion:")).length > 0 && (
            <ul className="mt-2 space-y-1">
              {lastAnalysis.agent_results.finance.findings.filter((f: string) => f.startsWith("AI suggestion:")).map((f: string, i: number) => <li key={i}>- {f.replace("AI suggestion: ", "")}</li>)}
            </ul>
          )}
        </div>
      </Card>
      <Card>
        <CardHeader title="Product Margin Table" subtitle="Detailed profitability" accent="#10b981" />
        <div className="p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-zinc-500 border-b border-zinc-100 dark:border-zinc-800">
                <th className="py-2">Product</th><th>Qty</th><th>Revenue</th><th>Cost</th><th>Profit</th><th>Margin %</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p: any, i: number) => (
                <tr key={i} className="border-b border-zinc-50 dark:border-zinc-800/50">
                  <td className="py-2 font-medium">{p.product_name}</td>
                  <td>{p.quantity_sold}</td>
                  <td>₹{money(p.revenue)}</td>
                  <td>₹{money(p.cost)}</td>
                  <td className={p.profit >= 0 ? "text-emerald-600" : "text-red-500"}>₹{money(p.profit)}</td>
                  <td>{p.margin_pct}%</td>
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
