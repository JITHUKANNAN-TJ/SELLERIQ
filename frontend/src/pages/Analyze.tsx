import { useState } from "react";
import { useSeller } from "../context/SellerContext";
import { Sparkles, RefreshCw, ExternalLink, CheckCircle2, AlertTriangle, Lightbulb } from "lucide-react";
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

  const run = async (question: string, refresh = false) => {
    setLoading(true);
    try {
      const r = await api.analyze(seller.id, question, refresh);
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
      <AgentHeader icon={<Sparkles size={22} />} title="Ask SELLERIQ" subtitle="Multi-agent analysis with live web research" accent="#6366f1" soft="#e0e7ff" />

      {/* Question Input */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
        <CardHeader title="Your question" subtitle="The orchestrator will route to the right agents" accent="#6366f1" />
        <div className="p-5 space-y-4">
          <textarea
            value={q}
            onChange={(e) => setQ(e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all resize-none"
            placeholder="Ask anything about your business..."
          />
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => setQ(s)}
                className="text-xs px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
              >
                {s.length > 40 ? s.slice(0, 40) + "…" : s}
              </button>
            ))}
          </div>
          <button
            disabled={loading || !q.trim()}
            onClick={() => run(q)}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium disabled:opacity-50 hover:from-indigo-500 hover:to-purple-500 transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Researching & Analyzing...
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Analyze
              </>
            )}
          </button>
          <p className="text-xs text-zinc-400 text-center">
            Each agent searches live web sources, then reasons over your data and those findings.
          </p>
        </div>
      </Card>

      {/* Loading */}
      {loading && <Loading text="Researching the web and running agents..." />}

      {/* Results */}
      {result && !result.error && (
        <div className="space-y-4 animate-fade-in-up">
          {/* Selected Agents */}
          <Card>
            <CardHeader title="Selected Agents" subtitle={(result.selected_agents || []).join(" · ")} accent="#6366f1" />
            <div className="px-5 pb-4 flex items-center justify-between gap-3">
              <span className="text-xs text-zinc-400">
                {result.sources?.length ? `${result.sources.length} live web sources used` : "Data-only analysis"}
              </span>
              <button
                onClick={() => run(q, true)}
                disabled={loading}
                className="text-xs px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw size={12} />
                Refresh web research
              </button>
            </div>
          </Card>

          {/* Findings */}
          <Card>
            <CardHeader title="Findings" subtitle="From all specialist agents" accent="#6366f1" />
            <div className="p-5">
              <ul className="space-y-2">
                {(result.findings || []).map((f: string, i: number) => (
                  <li key={i} className="flex items-start gap-3 p-3 rounded-xl bg-indigo-50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-800/30">
                    <div className="h-6 w-6 rounded-md bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
                      <Lightbulb size={14} className="text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <span className="text-sm text-indigo-900 dark:text-indigo-200">{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          {/* Analyst Insight */}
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

          {/* Sources */}
          <Card>
            <CardHeader title="Sources" subtitle="Real-time web references used in this analysis" accent="#64748b" />
            <div className="p-5">
              {result.sources?.length ? (
                <ul className="space-y-2">
                  {result.sources.map((s: string, i: number) => (
                    <li key={i} className="flex items-center gap-2 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                      <ExternalLink size={14} className="text-indigo-500 shrink-0" />
                      <a href={s} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline break-all">{s}</a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-zinc-500">No web sources captured.</p>
              )}
            </div>
          </Card>

          {/* Verification */}
          <Card>
            <CardHeader
              title="Verification"
              subtitle={`Verified: ${result.verification?.verified} · Confidence: ${result.verification?.confidence}`}
              accent="#64748b"
            />
            <div className="p-5">
              {result.verification?.issues?.length ? (
                <ul className="space-y-2">
                  {result.verification.issues.map((x: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30">
                      <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                      <span className="text-sm text-amber-800 dark:text-amber-300">{x}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800/30">
                  <CheckCircle2 size={20} className="text-emerald-600" />
                  <div>
                    <div className="text-sm font-medium text-emerald-800 dark:text-emerald-300">All checks passed</div>
                    <div className="text-xs text-emerald-600 dark:text-emerald-400">No issues detected</div>
                  </div>
                </div>
              )}
              {result.verification?.missing_data?.length > 0 && (
                <div className="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30">
                  <div className="text-xs font-medium text-amber-800 dark:text-amber-300 mb-1">Missing Data</div>
                  <div className="text-sm text-amber-700 dark:text-amber-400">{result.verification.missing_data.join(", ")}</div>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Error */}
      {result?.error && (
        <Card className="animate-fade-in-up">
          <div className="p-5 flex items-center gap-3">
            <AlertTriangle size={20} className="text-red-500" />
            <div className="text-sm text-red-500">{result.error}</div>
          </div>
        </Card>
      )}

      {/* History */}
      {history.length > 0 && (
        <Card className="animate-fade-in-up">
          <CardHeader title="Recent Questions" accent="#6366f1" />
          <div className="p-5">
            <ul className="space-y-2">
              {history.map((h, i) => (
                <li key={i} className="flex items-start gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer" onClick={() => setQ(h.question)}>
                  <div className="h-6 w-6 rounded-md bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
                    <Sparkles size={12} className="text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-zinc-700 dark:text-zinc-300 truncate">{h.question}</div>
                    <div className="text-xs text-zinc-400 mt-0.5">{h.at}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      )}
    </div>
  );
}