# Ask SELLERIQ — Detailed Explanation

**Ask SELLERIQ** is the flagship multi-agent analysis experience of SELLERIQ. It is the page
(`frontend/src/pages/Analyze.tsx`) where a seller asks a business question in plain language and
the AI workforce investigates, reasons, and answers.

## 1. Purpose

Small-scale e-commerce sellers do not think in dashboards. They think in questions:

- "Why are my profits decreasing even though sales are increasing?"
- "Which products have the lowest margins?"
- "What are my customers complaining about?"
- "Which products are running low on stock?"

Ask SELLERIQ converts those questions into a structured, evidence-backed multi-agent analysis.

## 2. User Flow

1. Seller opens **Ask SELLERIQ** (sidebar: Sparkles icon → "Ask SELLERIQ").
2. Types or selects a suggested question (textarea + suggestion chips).
3. Clicks **Analyze** (or the **Refresh web research** button to re-run with fresh sources).
4. Backend runs the multi-agent workflow for the selected seller.
5. Response is displayed:
   - Selected Agents
   - Findings (from all specialist agents)
   - Business Analyst Insight
   - Sources (clickable live web references)
   - Verification result
6. Question is added to recent history.

## 3. Architecture

```
Ask SELLERIQ (frontend)
   │
   ▼
POST /api/analyze { seller_id, question, refresh? }
   │
   ▼
LangGraph workflow: load_data → analyze
   │
   ▼
Orchestrator (backend/agents/orchestrator.py)
   ├── LLM routing  → selects specialist agents (finance / marketing / inventory / customer)
   │                  (keyword fallback included)
   ├── Specialist agents (each: analytics + realtime web research + grounded LLM)
   │     ├── Finance Agent
   │     ├── Marketing Agent
   │     ├── Inventory Agent
   │     └── Customer Agent
   ├── Business Analyst (cross-agent synthesis → recommendations)
   └── Verification Layer (consistency checks + web fact-check)
   │
   ▼
Unified analysis result stored in `Analysis` table + returned to frontend
```

## 4. The Specialists and What They Do

| Agent | Responsibility | Data + Web Research |
|---|---|---|
| Finance | Revenue, expenses, product cost, net profit, margin, low-margin products | Pricing/margin benchmarks, CAC benchmarks via web |
| Marketing | Listings, SEO, keywords, campaigns, conversions, weak products | SEO keywords, listing optimization, Reels/short-video, influencer marketing via web |
| Inventory | Low stock / stockout, slow movers, reorder suggestions, demand | Wholesale suppliers, seasonal demand via web |
| Customer | Sentiment, top complaints, AI summary | Product complaints/quality/returns via web |

Each specialist:
1. Computes rule-based analytics from the seller's data (CSV-loaded / sample / manual).
2. Runs **real-time web research** (DuckDuckGo + Bing + Google News, 1-hour cache).
3. Grounds its LLM reasoning on that web context (Gemini `gemini-3.5-flash`).
4. Returns findings + sources.

## 5. Business Analyst

- Consumes findings from all selected agents.
- Produces a concise executive insight + prioritized AI recommendations + market trends/opportunities.
- Its recommendations are **integrated into the Inventory AI action plan** (cross-agent loop).

## 6. Verification Layer

- Recomputes revenue/expenses from raw rows; flags mismatches.
- Detects missing data.
- Web fact-check pass for ad-spend benchmarks.
- Confidence level: high / medium / low.

## 7. Web Research Integration (Ask SELLERIQ)

- Every analysis runs targeted web searches (~3 per agent).
- Sources are collected and shown as clickable links.
- 1-hour cache; refresh button bypasses cache.
- Toggle in Settings (`/api/ai/web-research`).

## 8. UX Behaviour

- Loading states: "Researching the web & analyzing..." → agents work.
- Result cards: Selected Agents, Findings, Analyst Insight, Sources, Verification, Recent Questions.
- **Refresh web research** re-runs the question with fresh sources.
- Fallbacks: rule-based outputs when AI key unavailable.

## 9. Output Shape (simplified)

```json
{
  "question": "...",
  "selected_agents": ["finance", "marketing", "inventory", "customer"],
  "agent_results": { ... },
  "analyst": { "insight": "...", "ai_recommendations": [...] },
  "verification": { "verified": true, "confidence": "high", ... },
  "findings": ["..."],
  "sources": ["https://..."],
  "ai_powered": true
}
```

## 10. Current Status

- Backend: FastAPI + LangGraph + Gemini + web search — running.
- Frontend: React/Vite — Ask SELLERIQ page fully wired.
- Deploy: single-service via FastAPI static serving + `render.yaml`.
