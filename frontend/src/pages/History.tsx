import { History as HistoryIcon } from "lucide-react";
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
  if (loading) return <Loading />;

  return (
    <div className="space-y-6">
      <AgentHeader icon={<HistoryIcon size={22} />} title="Analysis History" subtitle="Past SELLERIQ runs" accent="#64748b" soft="#f1f5f9" />
      {rows.length === 0 ? (
        <EmptyState title="No analyses yet" hint="Run one from Ask SELLERIQ." />
      ) : (
        <div className="space-y-3">
          {rows.map((r: any) => (
            <Card key={r.id}>
              <div className="p-4">
                <div className="flex justify-between items-start">
                  <div className="font-medium text-sm">{r.question}</div>
                  <div className="text-xs text-zinc-500">{r.created_at ? new Date(r.created_at).toLocaleString() : ""}</div>
                </div>
                <div className="text-xs text-zinc-500 mt-1">
                  Agents: {(r.result?.selected_agents || []).join(", ")}
                </div>
                <div className="text-xs mt-2 text-zinc-600 dark:text-zinc-400">
                  {(r.result?.findings || []).slice(0, 3).map((f: string, i: number) => <div key={i}>• {f}</div>)}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
