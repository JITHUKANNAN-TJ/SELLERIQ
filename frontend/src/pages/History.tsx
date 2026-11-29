import { History as HistoryIcon, Sparkles, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { useSeller } from "../context/SellerContext";
import { EmptyState, Loading } from "../components/ui/Loading";
import { Card } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import { api } from "../services/api";

export default function History() {
  const { seller } = useSeller();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!seller) return;
    setLoading(true);
    api.analyses(seller.id).then(setRows).catch(() => setRows([])).finally(() => setLoading(false));
  }, [seller]);

  if (!seller) return <EmptyState title="No seller profile" />;
  if (loading) return <Loading text="Loading history..." />;

  return (
    <div className="space-y-6">
      <AgentHeader icon={<HistoryIcon size={22} />} title="Analysis History" subtitle="Past SELLERIQ runs" accent="#64748b" soft="#f1f5f9" />

      {rows.length === 0 ? (
        <EmptyState
          title="No analyses yet"
          hint="Run your first analysis from the Ask SELLERIQ page."
          icon={<Sparkles size={32} />}
          action={
            <button
              onClick={() => window.location.href = "/analyze"}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 transition-colors"
            >
              Start analyzing
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {rows.map((r: any, i: number) => (
            <Card key={r.id} className="animate-fade-in-up" style={{ animationDelay: `${i * 0.05}s` }}>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="h-10 w-10 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center shrink-0">
                      <Sparkles size={18} className="text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm text-zinc-900 dark:text-zinc-100">{r.question}</div>
                      <div className="flex items-center gap-2 mt-1.5 text-xs text-zinc-500">
                        <Clock size={12} />
                        {r.created_at ? new Date(r.created_at).toLocaleString() : ""}
                      </div>
                    </div>
                  </div>
                </div>
                {(r.result?.selected_agents || []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3 ml-13">
                    {r.result.selected_agents.map((a: string) => (
                      <span key={a} className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 capitalize">
                        {a}
                      </span>
                    ))}
                  </div>
                )}
                {(r.result?.findings || []).slice(0, 3).length > 0 && (
                  <div className="mt-3 ml-13 space-y-1.5">
                    {r.result.findings.slice(0, 3).map((f: string, i: number) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                        <span className="text-indigo-500 mt-0.5">•</span>
                        <span className="line-clamp-2">{f}</span>
                      </div>
                    ))}
                    {r.result.findings.length > 3 && (
                      <div className="text-xs text-zinc-400 pl-4">+{r.result.findings.length - 3} more findings</div>
                    )}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}