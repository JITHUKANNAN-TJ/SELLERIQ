import { useState } from "react";
import { useSeller } from "../context/SellerContext";
import { Sparkles } from "lucide-react";
import { EmptyState, Loading } from "../components/ui/Loading";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import { api } from "../services/api";

const SUGGESTIONS = [
  "Why are my profits decreasing even though my sales are increasing?",
  "Which products have the lowest margins?",
  "What are my customers complaining about?",
  "Which products are running low on stock?",
  "How can I improve my marketing?",
];

export default function Analyze() {
  const { seller, setLastAnalysis } = useSeller();
  const [q, setQ] = useState(SUGGESTIONS[0]);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  if (!seller) return <EmptyState title="No seller profile" hint="Onboard first." />;

  const run = async (question: string) => {
    setLoading(true);
    try {
      const r = await api.analyze(seller.id, question);
      setResult(r);
      setLastAnalysis(r);
      setHistory((h) => [{ question, at: new Date().toLocaleString() }, ...h].slice(0, 10));
    } catch (e: any) {
      setResult({ error: e.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <AgentHeader icon={<Sparkles size={22} />} title="Ask SELLERIQ" subtitle="Multi-agent analysis" accent="#6366f1" soft="#e0e7ff" />
      <Card>
        <CardHeader title="Your question" subtitle="The orchestrator will route to the right agents" accent="#6366f1" />
        <div className="p-5 space-y-3">
          <textarea
            value={q}
            onChange={(e) => setQ(e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => setQ(s)} className="text-xs px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700">
                {s.length > 40 ? s.slice(0, 40) + "…" : s}
              </button>
            ))}
          </div>
          <button
            disabled={loading || !q.trim()}
            onClick={() => run(q)}
            className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-medium disabled:opacity-50"
          >
            {loading ? "Analyzing..." : "Analyze"}
          </button>
        </div>
      </Card>

      {loading && <Loading text="Agents are working..." />}

      {result && !result.error && (
        <div className="space-y-4">
          <Card>
            <CardHeader title="Selected Agents" subtitle={(result.selected_agents || []).join(" · ")} accent="#6366f1" />
          </Card>

          <Card>
            <CardHeader title="Findings" subtitle="From all specialist agents" accent="#6366f1" />
            <div className="p-5">
              <ul className="space-y-2">
                {(result.findings || []).map((f: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="text-indigo-500 mt-0.5">•</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card>
            <CardHeader title="Business Analyst Insight" subtitle={result.analyst?.insight} accent="#6366f1" />
            <div className="p-5">
              <ul className="space-y-2">
                {(result.analyst?.combined_findings || []).map((f: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="text-indigo-500 mt-0.5">•</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card>
            <CardHeader title="Verification" subtitle={`Verified: ${result.verification?.verified} · Confidence: ${result.verification?.confidence}`} accent="#64748b" />
            <div className="p-5">
              {result.verification?.issues?.length ? (
                <ul className="space-y-1 text-sm text-amber-600">
                  {result.verification.issues.map((x: string, i: number) => <li key={i}>Warning: {x}</li>)}
                </ul>
              ) : (
                <p className="text-sm text-emerald-600">All checks passed. No issues detected.</p>
              )}
              {result.verification?.missing_data?.length > 0 && (
                <p className="text-sm text-amber-600 mt-2">Missing data: {result.verification.missing_data.join(", ")}</p>
              )}
            </div>
          </Card>
        </div>
      )}

      {result?.error && (
        <Card>
          <div className="p-5 text-red-500 text-sm">{result.error}</div>
        </Card>
      )}

      {history.length > 0 && (
        <Card>
          <CardHeader title="Recent Questions" accent="#6366f1" />
          <div className="p-5">
            <ul className="space-y-1 text-xs text-zinc-500">
              {history.map((h, i) => <li key={i}>{h.at} — {h.question}</li>)}
            </ul>
          </div>
        </Card>
      )}
    </div>
  );
}
