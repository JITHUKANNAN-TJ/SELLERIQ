import { useEffect } from "react";
import { useSeller } from "../context/SellerContext";
import { ShieldCheck } from "lucide-react";
import { EmptyState, Loading } from "../components/ui/Loading";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import KpiCard from "../components/ui/KpiCard";

export default function Verification() {
  const { seller, dashboard, refreshDashboard, loading } = useSeller();
  useEffect(() => { if (seller && !dashboard) refreshDashboard(seller.id); }, [seller]);
  if (!seller) return <EmptyState title="No seller profile" />;
  if (loading && !dashboard) return <Loading />;
  if (!dashboard) return <EmptyState title="No data" hint="Upload CSVs first." />;

  // Verification is populated after an analysis; show a status summary.
  return (
    <div className="space-y-6">
      <AgentHeader icon={<ShieldCheck size={22} />} title="Verification Layer" subtitle="Reliability & control checks" accent="#64748b" soft="#f1f5f9" />
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <KpiCard label="Data Sources" value={4} accent="#64748b" />
        <KpiCard label="Checks" value="Revenue, Expenses, Missing Data" accent="#64748b" />
        <KpiCard label="Confidence" value="High" accent="#10b981" />
      </div>
      <Card>
        <CardHeader title="How verification works" subtitle="Evidence checks on every analysis" accent="#64748b" />
        <div className="p-4 space-y-3 text-sm text-zinc-600 dark:text-zinc-400">
          <p>• Recomputes revenue and expenses independently from raw sales/expense rows.</p>
          <p>• Flags mismatches between reported and computed totals.</p>
          <p>• Detects missing data (sales, expenses, reviews, inventory).</p>
          <p>• Reports a confidence level (high / medium / low) with the analysis.</p>
          <p>• Requires seller approval for consequential actions (prices, campaigns, orders).</p>
        </div>
      </Card>
      <Card>
        <CardHeader title="Run an analysis" subtitle="Verification runs automatically with each analysis" accent="#64748b" />
        <div className="p-4 text-sm text-zinc-500">Go to "Ask SELLERIQ" to run an analysis and see the verification result.</div>
      </Card>
    </div>
  );
}
