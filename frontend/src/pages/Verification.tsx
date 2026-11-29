import { useEffect } from "react";
import { useSeller } from "../context/SellerContext";
import { EmptyState, Loading } from "../components/ui/Loading";
import KpiCard from "../components/ui/KpiCard";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import AgentChat from "../components/AgentChat";
import { ShieldCheck, Database, CheckCircle2, AlertTriangle, Link } from "lucide-react";

export default function Verification() {
  const { seller, dashboard, refreshDashboard, loading, lastAnalysis } = useSeller();
  useEffect(() => { if (seller && !dashboard) refreshDashboard(seller.id); }, [seller]);
  if (!seller) return <EmptyState title="No seller profile" />;
  if (loading && !dashboard) return <Loading text="Loading verification data..." />;
  if (!dashboard) return <EmptyState title="No data" hint="Upload CSVs first." />;

  const ver = lastAnalysis?.verification;
  const confidenceColor = ver?.confidence === "high" ? "#10b981" : ver?.confidence === "medium" ? "#f59e0b" : "#ef4444";

  return (
    <div className="space-y-6">
      <AgentHeader icon={<ShieldCheck size={22} />} title="Verification Layer" subtitle="Reliability & control checks" accent="#64748b" soft="#f1f5f9" />

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
        <KpiCard label="Data Sources" value={4} accent="#64748b" icon={<Database size={18} />} />
        <KpiCard label="Checks" value="3" accent="#64748b" icon={<CheckCircle2 size={18} />} hint="Revenue, Expenses, Missing Data" />
        <KpiCard label="Confidence" value={ver?.confidence ?? "—"} accent={confidenceColor} icon={<ShieldCheck size={18} />} />
      </div>

      {/* How it works */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
        <CardHeader title="How verification works" subtitle="Evidence checks on every analysis" accent="#64748b" />
        <div className="p-5 space-y-4 text-sm text-zinc-600 dark:text-zinc-400">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50">
            <div className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
              <Database size={16} className="text-slate-600 dark:text-slate-400" />
            </div>
            <div>
              <div className="font-medium text-zinc-900 dark:text-zinc-100">Independent Recalculation</div>
              <div className="text-xs mt-0.5">Recomputes revenue and expenses independently from raw sales/expense rows.</div>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50">
            <div className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
              <AlertTriangle size={16} className="text-slate-600 dark:text-slate-400" />
            </div>
            <div>
              <div className="font-medium text-zinc-900 dark:text-zinc-100">Mismatch Detection</div>
              <div className="text-xs mt-0.5">Flags mismatches between reported and computed totals.</div>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50">
            <div className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
              <CheckCircle2 size={16} className="text-slate-600 dark:text-slate-400" />
            </div>
            <div>
              <div className="font-medium text-zinc-900 dark:text-zinc-100">Missing Data Detection</div>
              <div className="text-xs mt-0.5">Detects missing data (sales, expenses, reviews, inventory).</div>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50">
            <div className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
              <ShieldCheck size={16} className="text-slate-600 dark:text-slate-400" />
            </div>
            <div>
              <div className="font-medium text-zinc-900 dark:text-zinc-100">Approval Required</div>
              <div className="text-xs mt-0.5">Requires seller approval for consequential actions (prices, campaigns, orders).</div>
            </div>
          </div>
        </div>
      </Card>

      {/* Latest Verification Result */}
      {ver && (
        <Card className="animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
          <CardHeader title="Latest Verification Result" subtitle={`Verified: ${ver.verified} · Confidence: ${ver.confidence}`} accent="#64748b" />
          <div className="p-5">
            {ver.issues?.length ? (
              <div className="space-y-2">
                {ver.issues.map((x: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30">
                    <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                    <span className="text-sm text-amber-800 dark:text-amber-300">{x}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800/30">
                <CheckCircle2 size={20} className="text-emerald-600" />
                <div>
                  <div className="text-sm font-medium text-emerald-800 dark:text-emerald-300">All checks passed</div>
                  <div className="text-xs text-emerald-600 dark:text-emerald-400">No issues detected</div>
                </div>
              </div>
            )}
            {ver.missing_data?.length > 0 && (
              <div className="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30">
                <div className="text-xs font-medium text-amber-800 dark:text-amber-300 mb-1">Missing Data</div>
                <div className="text-sm text-amber-700 dark:text-amber-400">{ver.missing_data.join(", ")}</div>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Web Fact-Check Sources */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.35s" }}>
        <CardHeader title="Web Fact-Check Sources" subtitle="Live references" accent="#64748b" />
        <div className="p-4 text-sm text-zinc-600 dark:text-zinc-400">
          {ver?.sources?.length ? (
            <ul className="space-y-2">
              {ver.sources.map((s: string, i: number) => (
                <li key={i} className="flex items-center gap-2 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                  <Link size={14} className="text-slate-500 shrink-0" />
                  <a href={s} target="_blank" rel="noreferrer" className="text-xs text-slate-600 dark:text-slate-400 hover:underline break-all">{s}</a>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No fact-check sources yet" hint="Run an analysis to see fact-check sources." />}
        </div>
      </Card>

      <AgentChat agent="verification" accent="#64748b" title="Verification Agent" />
    </div>
  );
}