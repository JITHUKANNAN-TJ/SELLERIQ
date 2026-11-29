import { useEffect } from "react";
import { useSeller } from "../context/SellerContext";
import { EmptyState, Loading } from "../components/ui/Loading";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import AgentChat from "../components/AgentChat";
import KpiCard from "../components/ui/KpiCard";
import { ShieldCheck } from "lucide-react";

export default function Verification() {
  const { seller, dashboard, refreshDashboard, loading, lastAnalysis } = useSeller();
  useEffect(() => { if (seller && !dashboard) refreshDashboard(seller.id); }, [seller]);
  if (!seller) return <EmptyState title="No seller profile" />;
  if (loading && !dashboard) return <Loading />;
  if (!dashboard) return <EmptyState title="No data" hint="Upload CSVs first." />;

  const ver = lastAnalysis?.verification;

  return (
    <div className="space-y-6">
      <AgentHeader icon={<ShieldCheck size={22} />} title="Verification Layer" subtitle="Reliability & control checks" accent="#64748b" soft="#f1f5f9" />
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <KpiCard label="Data Sources" value={4} accent="#64748b" />
        <KpiCard label="Checks" value="Revenue, Expenses, Missing Data" accent="#64748b" />
        <KpiCard label="Confidence" value={ver?.confidence ?? "—"} accent="#10b981" />
      </div>
      <Card>
        <CardHeader title="How verification works" subtitle="Evidence checks on every analysis" accent="#64748b" />
        <div className="p-4 space-y-3 text-sm text-zinc-600 dark:text-zinc-400">
          <p>Recomputes revenue and expenses independently from raw sales/expense rows.</p>
          <p>Flags mismatches between reported and computed totals.</p>
          <p>Detects missing data (sales, expenses, reviews, inventory).</p>
          <p>Reports a confidence level (high / medium / low) with the analysis.</p>
          <p>Requires seller approval for consequential actions (prices, campaigns, orders).</p>
          <p>Cross-checks against live web research for ad-spend benchmarks.</p>
        </div>
      </Card>
      {ver && (
        <Card>
          <CardHeader title="Latest Verification Result" subtitle={`Verified: ${ver.verified} · Confidence: ${ver.confidence}`} accent="#64748b" />
          <div className="p-4">
            {ver.issues?.length ? (
              <ul className="space-y-1 text-sm text-amber-600">
                {ver.issues.map((x: string, i: number) => <li key={i}>Warning: {x}</li>)}
              </ul>
            ) : (
              <p className="text-sm text-emerald-600">All checks passed. No issues detected.</p>
            )}
            {ver.missing_data?.length > 0 && (
              <p className="text-sm text-amber-600 mt-2">Missing data: {ver.missing_data.join(", ")}</p>
            )}
          </div>
        </Card>
      )}
      <Card>
        <CardHeader title="Web Fact-Check Sources" subtitle="Live references" accent="#64748b" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {ver?.sources?.length ? (
            <ul className="space-y-1 text-xs">
              {ver.sources.map((s: string, i: number) => (
                <li key={i}><a href={s} target="_blank" rel="noreferrer" className="text-slate-600 hover:underline break-all">{s}</a></li>
              ))}
            </ul>
          ) : "Run an analysis to see fact-check sources."}
        </div>
      </Card>
      <AgentChat agent="verification" accent="#64748b" title="Verification Agent" />
    </div>
  );
}