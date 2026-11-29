import { useEffect, useRef, useState } from "react";
import { Send, Trash2, RefreshCw, Bot, Sparkles, ExternalLink, Lightbulb, ArrowRight } from "lucide-react";
import { Card, CardHeader } from "./ui/Card";
import { useSeller } from "../context/SellerContext";
import { api } from "../services/api";

interface Msg {
  role: "user" | "assistant";
  content: string;
  key_points?: string[];
  actions?: string[];
  sources?: string[];
  model?: string;
}

const SUGGESTIONS: Record<string, string[]> = {
  finance: [
    "Why is my net margin so low?",
    "Which products should I reprice?",
    "Where is my advertising spend going?",
  ],
  marketing: [
    "Which marketing channel should I invest in first?",
    "How do I improve my weak product listings?",
    "Give me a 30-day Reels and TikTok plan.",
  ],
  inventory: [
    "What should I reorder this week?",
    "How do I reduce slow-moving stock?",
    "What safety stock level should I keep?",
  ],
  customer: [
    "What are customers most unhappy about?",
    "How do I turn negative reviews around?",
    "Which products get the best feedback?",
  ],
  analyst: [
    "What is the single biggest risk to my business?",
    "Rank my priorities for next quarter.",
    "Where are the fastest growth opportunities?",
  ],
  verification: [
    "Can I trust these numbers?",
    "What data is missing?",
    "Which claims need more evidence?",
  ],
};

export default function AgentChat({ agent, accent, title }: { agent: string; accent: string; title: string }) {
  const { seller } = useSeller();
  const storageKey = seller ? `selleriq:chat:${seller.id}:${agent}` : "";
  const [state, setState] = useState<{ key: string; messages: Msg[] }>({ key: "", messages: [] });
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const messages = state.messages;

  useEffect(() => {
    if (!storageKey) {
      setState({ key: "", messages: [] });
      return;
    }
    let loaded: Msg[] = [];
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(raw)) loaded = raw;
    } catch {
      loaded = [];
    }
    setState({ key: storageKey, messages: loaded });
  }, [storageKey]);

  useEffect(() => {
    if (state.key && state.key === storageKey) {
      localStorage.setItem(state.key, JSON.stringify(state.messages.slice(-40)));
    }
  }, [state, storageKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, busy]);

  const send = async (text: string, refresh = false) => {
    const question = text.trim();
    if (!question || busy || !seller) return;
    const current = messages;
    const next: Msg[] = [...current, { role: "user", content: question }];
    setState({ key: storageKey, messages: next });
    setInput("");
    setBusy(true);
    setError("");
    try {
      const history = next.slice(-10).map((m) => ({ role: m.role, content: m.content }));
      const r = await api.agentChat(agent, seller.id, question, history, refresh);
      const reply: Msg = {
        role: "assistant",
        content: r.answer || "No answer was returned.",
        key_points: r.key_points || [],
        actions: r.actions || [],
        sources: r.sources || [],
        model: r.model || undefined,
      };
      setState({ key: storageKey, messages: [...next, reply] });
    } catch (e: any) {
      setError(e?.message || "The agent could not answer right now.");
      setState({ key: storageKey, messages: current });
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    setState({ key: storageKey, messages: [] });
    setError("");
    if (storageKey) localStorage.removeItem(storageKey);
  };

  const lastQuestion = [...messages].reverse().find((m) => m.role === "user")?.content;

  return (
    <Card className="animate-fade-in-up" style={{ animationDelay: "0.5s" }}>
      <CardHeader
        title={`Ask the ${title}`}
        subtitle="Expert answers grounded in your data and live web research"
        accent={accent}
      />

      {/* Toolbar */}
      <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800/60 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="h-6 w-6 rounded-md flex items-center justify-center" style={{ background: `${accent}15`, color: accent }}>
            <Bot size={14} />
          </div>
          <span>Private conversation with this specialist</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => lastQuestion && send(lastQuestion, true)}
            disabled={busy || !lastQuestion}
            title="Refresh web research and ask again"
            className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors"
          >
            <RefreshCw size={14} />
          </button>
          <button
            onClick={clear}
            disabled={busy || !messages.length}
            title="Clear conversation"
            className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="p-5 space-y-4 max-h-[32rem] overflow-y-auto scrollbar-thin">
        {messages.length === 0 && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-start gap-3 p-4 rounded-xl" style={{ background: `${accent}08`, border: `1px solid ${accent}20` }}>
              <div className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${accent}20`, color: accent }}>
                <Sparkles size={16} />
              </div>
              <div>
                <div className="text-sm font-medium" style={{ color: accent }}>Ask anything</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  The agent uses your uploaded numbers, conversation history, and current web sources.
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {(SUGGESTIONS[agent] || []).map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  disabled={busy}
                  className="text-xs px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-50 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"} animate-fade-in-up`}>
            <div className={`max-w-[90%] ${m.role === "user" ? "" : "flex gap-2.5"}`}>
              {m.role === "assistant" && (
                <div className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0 mt-1" style={{ background: `${accent}15`, color: accent }}>
                  <Bot size={16} />
                </div>
              )}
              <div
                className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "text-white shadow-lg"
                    : "bg-zinc-50 dark:bg-zinc-800/60 text-zinc-700 dark:text-zinc-200 border border-zinc-100 dark:border-zinc-700/50"
                }`}
                style={m.role === "user" ? { background: `linear-gradient(135deg, ${accent}, ${accent}dd)` } : undefined}
              >
                <div className="whitespace-pre-wrap">{m.content}</div>

                {m.role === "assistant" && m.key_points && m.key_points.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-zinc-200 dark:border-zinc-700">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 flex items-center gap-1">
                      <Lightbulb size={12} /> Key Points
                    </div>
                    <ul className="space-y-1 text-xs">
                      {m.key_points.map((p, j) => (
                        <li key={j} className="flex items-start gap-1.5">
                          <span style={{ color: accent }}>•</span>
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {m.role === "assistant" && m.actions && m.actions.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-zinc-200 dark:border-zinc-700">
                    <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-1" style={{ color: accent }}>
                      <ArrowRight size={12} /> Next Actions
                    </div>
                    <ul className="space-y-1 text-xs">
                      {m.actions.map((a, j) => (
                        <li key={j} className="flex items-start gap-1.5">
                          <span style={{ color: accent }}>→</span>
                          <span>{a}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {m.role === "assistant" && m.sources && m.sources.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-zinc-200 dark:border-zinc-700 flex flex-wrap gap-1.5">
                    {m.sources.slice(0, 6).map((s, j) => (
                      <a key={j} href={s} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg transition-colors" style={{ background: `${accent}15`, color: accent }}>
                        <ExternalLink size={10} />
                        Source {j + 1}
                      </a>
                    ))}
                  </div>
                )}

                {m.role === "assistant" && m.model && (
                  <div className="mt-2 text-[10px] text-zinc-400 flex items-center gap-1">
                    <div className="h-1 w-1 rounded-full" style={{ background: accent }} />
                    {m.model}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {busy && (
          <div className="flex items-center gap-3 animate-fade-in">
            <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: `${accent}15`, color: accent }}>
              <Bot size={16} />
            </div>
            <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-100 dark:border-zinc-700/50">
              <div className="flex gap-1">
                <div className="h-1.5 w-1.5 rounded-full animate-bounce" style={{ background: accent, animationDelay: "0ms" }} />
                <div className="h-1.5 w-1.5 rounded-full animate-bounce" style={{ background: accent, animationDelay: "150ms" }} />
                <div className="h-1.5 w-1.5 rounded-full animate-bounce" style={{ background: accent, animationDelay: "300ms" }} />
              </div>
              <span className="text-xs text-zinc-500">Researching & drafting...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800/30 text-sm text-red-600 dark:text-red-400 animate-fade-in">
            {error}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-zinc-100 dark:border-zinc-800/60">
        <div className="flex items-end gap-2">
          <div className="flex-1 relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              rows={1}
              placeholder={`Ask the ${title} anything...`}
              className="w-full resize-none rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 pr-12 text-sm focus:outline-none focus:ring-2 focus:border-transparent transition-all"
              style={{ focusRingColor: accent } as any}
              onFocus={(e) => e.currentTarget.style.boxShadow = `0 0 0 2px ${accent}40`}
              onBlur={(e) => e.currentTarget.style.boxShadow = ""}
            />
          </div>
          <button
            onClick={() => send(input)}
            disabled={busy || !input.trim()}
            className="p-3 rounded-xl text-white disabled:opacity-40 transition-all hover:scale-105 active:scale-95 shadow-lg"
            style={{ background: `linear-gradient(135deg, ${accent}, ${accent}dd)`, boxShadow: `0 4px 14px ${accent}40` }}
            title="Send message"
          >
            <Send size={16} />
          </button>
        </div>
        <div className="flex items-center justify-between mt-2 px-1">
          <span className="text-[10px] text-zinc-400">Press Enter to send · Shift+Enter for new line</span>
          {messages.length > 0 && (
            <span className="text-[10px] text-zinc-400">{messages.length} messages</span>
          )}
        </div>
      </div>
    </Card>
  );
}