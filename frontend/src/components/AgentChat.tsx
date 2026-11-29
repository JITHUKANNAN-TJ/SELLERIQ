import { useEffect, useRef, useState } from "react";
import { MessageSquare, Send, Trash2, RefreshCw } from "lucide-react";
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
    <Card>
      <CardHeader
        title={`Ask the ${title}`}
        subtitle="Expert answers grounded in your data and live web research"
        accent={accent}
      />
      <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <MessageSquare size={14} style={{ color: accent }} />
          <span>Private conversation with this specialist</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => lastQuestion && send(lastQuestion, true)}
            disabled={busy || !lastQuestion}
            title="Refresh web research and ask again"
            className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40"
          >
            <RefreshCw size={15} />
          </button>
          <button
            onClick={clear}
            disabled={busy || !messages.length}
            title="Clear conversation"
            className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <div className="p-5 space-y-3 max-h-[28rem] overflow-y-auto">
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-zinc-500">
              Ask anything in this field. The agent uses your uploaded numbers, the conversation so far and current web sources.
            </p>
            <div className="flex flex-wrap gap-2">
              {(SUGGESTIONS[agent] || []).map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  disabled={busy}
                  className="text-xs px-3 py-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm ${
                m.role === "user" ? "text-white" : "bg-zinc-50 dark:bg-zinc-800/60 text-zinc-700 dark:text-zinc-200 border border-zinc-100 dark:border-zinc-700"
              }`}
              style={m.role === "user" ? { background: accent } : undefined}
            >
              <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>
              {m.role === "assistant" && m.key_points && m.key_points.length > 0 && (
                <ul className="mt-2 pt-2 border-t border-zinc-200 dark:border-zinc-700 space-y-1 text-xs">
                  {m.key_points.map((p, j) => <li key={j}>- {p}</li>)}
                </ul>
              )}
              {m.role === "assistant" && m.actions && m.actions.length > 0 && (
                <div className="mt-2 text-xs">
                  <div className="font-semibold" style={{ color: accent }}>Next actions</div>
                  <ul className="space-y-1 mt-1">
                    {m.actions.map((a, j) => <li key={j}>- {a}</li>)}
                  </ul>
                </div>
              )}
              {m.role === "assistant" && m.sources && m.sources.length > 0 && (
                <div className="mt-2 pt-2 border-t border-zinc-200 dark:border-zinc-700 flex flex-wrap gap-2">
                  {m.sources.slice(0, 6).map((s, j) => (
                    <a key={j} href={s} target="_blank" rel="noreferrer" className="text-[11px] underline" style={{ color: accent }}>
                      Source {j + 1}
                    </a>
                  ))}
                </div>
              )}
              {m.role === "assistant" && m.model && (
                <div className="mt-2 text-[10px] text-zinc-400">{m.model}</div>
              )}
            </div>
          </div>
        ))}

        {busy && (
          <div className="flex items-center gap-2 text-sm text-zinc-500">
            <RefreshCw size={14} className="animate-spin" style={{ color: accent }} />
            The specialist is researching and drafting a detailed answer...
          </div>
        )}
        {error && <div className="text-sm text-red-500">{error}</div>}
        <div ref={bottomRef} />
      </div>

      <div className="p-4 border-t border-zinc-100 dark:border-zinc-800 flex items-end gap-2">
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
          placeholder={`Ask the ${title} anything in your field...`}
          className="flex-1 resize-none rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-300 dark:focus:ring-zinc-600"
        />
        <button
          onClick={() => send(input)}
          disabled={busy || !input.trim()}
          className="p-2.5 rounded-xl text-white disabled:opacity-40"
          style={{ background: accent }}
          title="Send message"
        >
          <Send size={16} />
        </button>
      </div>
    </Card>
  );
}
