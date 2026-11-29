import { useEffect } from "react";
import { api } from "../services/api";
import { useSeller } from "../context/SellerContext";
import { LayoutDashboard, TrendingUp, TrendingDown, DollarSign, Star } from "lucide-react";
import KpiCard from "../components/ui/KpiCard";
import { Card, CardHeader } from "../components/ui/Card";
import { Loading, EmptyState } from "../components/ui/Loading";
import AgentHeader from "../components/ui/AgentHeader";
import { XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell, Legend,
} from "recharts";

const money = (n: any) => (typeof n === "number" ? n.toLocaleString() : n);

export default function Dashboard() {
  const { seller, dashboard, refreshDashboard, loading } = useSeller();

  useEffect(() => {
    if (seller && !dashboard) refreshDashboard(seller.id);
  }, [seller]);

  if (!seller) {
    return (
      <EmptyState
        title="Welcome to SELLERIQ"
        hint="Complete onboarding to see your business intelligence dashboard."
        icon={<LayoutDashboard size={32} />}
        action={
          <button
            onClick={() => window.location.href = "/onboard"}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 transition-colors"
          >
            Get Started
          </button>
        }
      />
    );
  }
  if (loading && !dashboard) return <Loading text="Loading your dashboard..." />;
  if (!dashboard) return <EmptyState title="No data yet" hint="Upload your CSV files or load sample data to see insights." />;

  const s = dashboard.summary || {};
  const products = (dashboard.product_profitability || []).filter((p: any) => p.product_name && (p.revenue > 0 || p.profit > 0 || p.quantity_sold > 0));
  const inv = dashboard.inventory || { low_stock: [], slow_moving: [] };
  const sent = dashboard.sentiment || {};
  const expenses = dashboard.expense_breakdown || {};

  const expenseData = Object.entries(expenses).map(([k, v]) => ({ name: k, value: v as number }));
  const COLORS = ["#10b981", "#8b5cf6", "#0ea5e9", "#f59e0b", "#6366f1", "#64748b"];

  const revenueProfitData = [
    { name: "Revenue", value: s.revenue || 0, fill: "#10b981" },
    { name: "Expenses", value: s.expenses || 0, fill: "#ef4444" },
    { name: "Profit", value: s.net_profit || 0, fill: s.net_profit >= 0 ? "#10b981" : "#ef4444" },
  ];

  return (
    <div className="space-y-6">
      <AgentHeader
        icon={<LayoutDashboard size={22} />}
        title="Business Overview"
        subtitle={`${seller.name} · ${seller.business_type}`}
        accent="#10b981"
        soft="#d1fae5"
      />

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
        <KpiCard label="Revenue" value={`₹${money(s.revenue)}`} accent="#10b981" icon={<DollarSign size={18} />} />
        <KpiCard
          label="Net Profit"
          value={`₹${money(s.net_profit)}`}
          accent={s.net_profit >= 0 ? "#10b981" : "#ef4444"}
          icon={s.net_profit >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
          trend={s.net_profit >= 0 ? "up" : "down"}
        />
        <KpiCard label="Margin" value={`${s.profit_margin_pct}%`} accent="#6366f1" icon={<TrendingUp size={18} />} />
        <KpiCard label="Avg Rating" value={sent.avg_rating ?? "—"} accent="#f59e0b" icon={<Star size={18} />} />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
        <Card>
          <CardHeader title="Revenue vs Profit" subtitle="High-level financial snapshot" accent="#10b981" />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueProfitData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.5} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    background: "white",
                    border: "1px solid #e4e4e7",
                    borderRadius: "12px",
                    boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                  }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {revenueProfitData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Expense Breakdown" subtitle="Where your money goes" accent="#8b5cf6" />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={expenseData} dataKey="value" nameKey="name" outerRadius={90} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                  {expenseData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="none" />)}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "white",
                    border: "1px solid #e4e4e7",
                    borderRadius: "12px",
                    boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Product Profitability */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
        <CardHeader title="Product Profitability" subtitle="Profit by product" accent="#0ea5e9" />
        <div className="p-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={products}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.5} />
              <XAxis dataKey="product_name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  background: "white",
                  border: "1px solid #e4e4e7",
                  borderRadius: "12px",
                  boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                }}
              />
              <Bar dataKey="profit" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
        <Card>
          <CardHeader title="Inventory Alerts" subtitle={`${inv.low_stock?.length || 0} low stock · ${inv.slow_moving?.length || 0} slow moving`} accent="#f59e0b" />
          <div className="p-4">
            {inv.low_stock?.length ? (
              <ul className="space-y-2">
                {inv.low_stock.map((it: any, i: number) => (
                  <li key={i} className="flex items-center justify-between text-sm p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-red-500" />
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
          <CardHeader title="Customer Sentiment" subtitle={`${sent.positive || 0} positive · ${sent.negative || 0} negative`} accent="#8b5cf6" />
          <div className="p-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={[{ name: "Positive", value: sent.positive || 0 }, { name: "Negative", value: sent.negative || 0 }, { name: "Neutral", value: sent.neutral || 0 }]} dataKey="value" nameKey="name" outerRadius={80} label>
                  <Cell fill="#10b981" />
                  <Cell fill="#ef4444" />
                  <Cell fill="#94a3b8" />
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "white",
                    border: "1px solid #e4e4e7",
                    borderRadius: "12px",
                    boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recommendations */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.5s" }}>
        <CardHeader title="Recommendations" subtitle="AI-generated, seller approval for consequential actions" accent="#6366f1" />
        <div className="p-4">
          <RecommendationList items={dashboard.recommendations || []} />
        </div>
      </Card>
    </div>
  );
}

function RecommendationList({ items }: { items: any[] }) {
  if (!items.length) return <EmptyState title="No recommendations yet" hint="Run an analysis to generate insights." />;
  return (
    <ul className="space-y-2">
      {items.map((r: any) => (
        <li key={r.id} className="flex items-start justify-between gap-3 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
          <div className="flex-1">
            <div className="font-medium text-sm">{r.title}</div>
            <div className="text-xs text-zinc-500 mt-1 flex items-center gap-2">
              <span className="capitalize">{r.category}</span>
              <span>·</span>
              <span className="capitalize">{r.priority} priority</span>
              <span>·</span>
              <span className={`capitalize ${r.status === "approved" ? "text-emerald-600" : r.status === "rejected" ? "text-red-500" : "text-amber-600"}`}>{r.status}</span>
            </div>
          </div>
          {r.requires_approval && r.status === "pending" && (
            <div className="flex gap-2 shrink-0">
              <button
                className="px-4 py-1.5 text-xs rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 transition-colors font-medium"
                onClick={async () => { await api.approve(r.id, "approved"); }}
              >
                Approve
              </button>
              <button
                className="px-4 py-1.5 text-xs rounded-lg bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors font-medium"
                onClick={async () => { await api.approve(r.id, "rejected"); }}
              >
                Reject
              </button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}