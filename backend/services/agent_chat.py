"""Focused, expert-level chat for a single specialist agent.

Each agent answers only from its own domain, using the seller's uploaded data,
conversation history and live web research. When the configured model is
unavailable or out of quota, a data-grounded rule-based answer is returned.
"""
import json

from . import analytics, llm, web_search


AGENT_PROFILES = {
    "finance": {
        "name": "Finance Agent",
        "persona": "a senior e-commerce CFO and FP&A leader with deep expertise in unit economics, contribution margin, pricing strategy, cash flow and retail financial reporting",
        "scope": "revenue, costs, margins, pricing, expenses, cash flow and profitability",
        "research_topics": ["profit margin benchmark", "advertising cost per acquisition benchmark"],
        "suggestions": [
            "Why is my net margin so low?",
            "Which products should I reprice?",
            "Where is my advertising spend going?",
            "How much cash flow do I need for next month?",
        ],
    },
    "marketing": {
        "name": "Marketing Agent",
        "persona": "a senior e-commerce growth strategist with deep expertise in SEO, marketplace listing optimization, short-form video (Reels, TikTok, Shorts), influencer marketing, paid social and conversion rate optimization",
        "scope": "SEO, listings, campaigns, channels, content formats, influencers and conversion",
        "research_topics": ["listing optimization", "social media marketing reels", "influencer marketing strategy"],
        "suggestions": [
            "Which marketing channel should I invest in first?",
            "How do I improve my weak product listings?",
            "Give me a 30-day Reels and TikTok plan.",
            "What SEO keywords should I target?",
        ],
    },
    "inventory": {
        "name": "Inventory Agent",
        "persona": "a senior supply-chain and operations director with deep expertise in demand forecasting, safety stock, reorder economics, supplier negotiation and working-capital efficiency",
        "scope": "stock levels, reorder quantities, suppliers, demand forecasts and slow-moving inventory",
        "research_topics": ["wholesale supplier negotiation", "seasonal demand forecasting"],
        "suggestions": [
            "What should I reorder this week?",
            "How do I reduce slow-moving stock?",
            "What safety stock level should I keep?",
            "How can I negotiate better supplier terms?",
        ],
    },
    "customer": {
        "name": "Customer Agent",
        "persona": "a senior customer intelligence and behavioral-economics expert with deep expertise in review analytics, sentiment analysis, complaint root-cause analysis and retention strategy",
        "scope": "reviews, ratings, sentiment, complaints, customer psychology and retention",
        "research_topics": ["product returns complaints", "customer retention ecommerce"],
        "suggestions": [
            "What are customers most unhappy about?",
            "How do I turn negative reviews around?",
            "Which products get the best feedback?",
            "What retention campaigns should I run?",
        ],
    },
    "analyst": {
        "name": "Business Analyst",
        "persona": "a senior cross-functional business analyst and e-commerce strategist with deep expertise in business intelligence, market research, prioritization and executive decision-making",
        "scope": "cross-agent synthesis, strategy, market trends, priorities and opportunities",
        "research_topics": ["market trends", "online retail growth forecast"],
        "suggestions": [
            "What is the single biggest risk to my business?",
            "Rank my priorities for next quarter.",
            "Where are the fastest growth opportunities?",
            "Summarize my business in plain terms.",
        ],
    },
    "verification": {
        "name": "Verification Agent",
        "persona": "a meticulous data-quality and fact-checking lead with deep expertise in financial reconciliation, evidence validation, source auditing and claim verification",
        "scope": "data consistency, evidence quality, confidence levels and fact checking",
        "research_topics": ["advertising spend percentage revenue"],
        "suggestions": [
            "Can I trust these numbers?",
            "What data is missing?",
            "Which claims need more evidence?",
            "How reliable are the web sources?",
        ],
    },
}


def _compact(value, limit=4500):
    text = json.dumps(value, default=str, ensure_ascii=False)
    return text if len(text) <= limit else text[:limit] + " ...(truncated)"


def build_context(agent: str, data: dict, seller_profile: dict) -> dict:
    """Build a compact, field-specific evidence pack for one agent."""
    context = {}
    if agent == "finance":
        summary = analytics.profit_summary(data["sales"], data["expenses"], data["products"])
        products = analytics.product_profitability(data["sales"], data["products"])
        context = {
            "summary": summary,
            "product_profitability": sorted(products, key=lambda p: p["margin_pct"])[:10],
            "expense_breakdown": analytics.expense_breakdown(data["expenses"]),
        }
    elif agent == "marketing":
        products = data["products"].head(15).to_dict(orient="records") if not data["products"].empty else []
        weak = []
        try:
            agg = data["sales"].groupby("product_name")["quantity"].sum()
            avg = agg.mean() if len(agg) else 0
            weak = [{"product_name": k, "quantity_sold": int(v)} for k, v in agg.items() if v < avg * 0.5][:10]
        except Exception:
            pass
        context = {"products": products, "weak_conversion_products": weak}
    elif agent == "inventory":
        status = analytics.inventory_status(data["inventory"], data["sales"])
        context = {
            "low_stock": status["low_stock"][:15],
            "slow_moving": status["slow_moving"][:15],
            "tracked_items": len(data["inventory"]),
        }
    elif agent == "customer":
        sentiment = analytics.review_sentiment(data["reviews"])
        sample = data["reviews"].head(15).to_dict(orient="records") if not data["reviews"].empty else []
        context = {"sentiment": sentiment, "review_sample": sample}
    elif agent == "analyst":
        summary = analytics.profit_summary(data["sales"], data["expenses"], data["products"])
        status = analytics.inventory_status(data["inventory"], data["sales"])
        sentiment = analytics.review_sentiment(data["reviews"])
        context = {
            "summary": summary,
            "low_stock_count": len(status["low_stock"]),
            "slow_moving_count": len(status["slow_moving"]),
            "review_sentiment": {k: sentiment[k] for k in ("total_reviews", "positive", "negative", "neutral", "avg_rating")},
            "top_complaints": sentiment["top_complaints"],
        }
    elif agent == "verification":
        computed_revenue = float(data["sales"]["revenue"].sum()) if not data["sales"].empty else 0.0
        computed_expenses = float(data["expenses"]["amount"].sum()) if not data["expenses"].empty else 0.0
        missing = [name for name in ("sales", "expenses", "inventory", "reviews") if data[name].empty]
        context = {
            "computed_revenue": round(computed_revenue, 2),
            "computed_expenses": round(computed_expenses, 2),
            "missing_data": missing,
            "row_counts": {name: len(data[name]) for name in ("sales", "expenses", "inventory", "reviews", "products")},
        }
    return context


def research(agent: str, question: str, seller_profile: dict, refresh: bool = False) -> list:
    if refresh:
        web_search.clear_cache()
    bt = (seller_profile or {}).get("business_type") or "e-commerce"
    profile = AGENT_PROFILES[agent]
    queries = [f"{bt} {topic}" for topic in profile["research_topics"][:2]]
    key_terms = " ".join(question.split()[:8])
    if key_terms:
        queries.append(f"{bt} {key_terms}")
    try:
        return web_search.search_many(queries, max_results=3)
    except Exception:
        return []


def format_history(history) -> str:
    lines = []
    for turn in (history or [])[-10:]:
        try:
            role = str(turn.get("role", "user")).lower()
            content = str(turn.get("content", "")).strip()
        except Exception:
            continue
        if not content:
            continue
        label = "Seller" if role == "user" else "You"
        lines.append(f"{label}: {content[:600]}")
    return "\n".join(lines) or "No previous messages."


def build_prompt(agent, question, context, web_context, history_text, seller_profile):
    profile = AGENT_PROFILES[agent]
    return (
        f"You are {profile['persona']} inside SELLERIQ, a multi-agent AI workforce for e-commerce sellers.\n"
        f"You are the MASTER of your field. Your field is: {profile['scope']}.\n"
        "Rules:\n"
        "1. Stay strictly inside your field. If a question belongs to another specialist, say which agent should handle it.\n"
        "2. Answer the seller's latest question directly and in detail. Explain the reasoning with the actual numbers provided.\n"
        "3. Use the seller data and the real-time web research as evidence. Cite a URL when you rely on a web fact.\n"
        "4. Never invent numbers. If information is missing, name exactly what data is needed.\n"
        "5. Finish with specific next actions the seller can take.\n"
        f"Return JSON only with keys: answer (string, detailed and well structured), "
        f"key_points (list of strings), actions (list of strings), sources (list of URLs actually used).\n\n"
        f"Seller profile: {_compact(seller_profile or {}, 800)}\n"
        f"Your field data: {_compact(context)}\n"
        f"Real-time web research:\n{web_context or 'No web results available.'}\n\n"
        f"Conversation so far:\n{history_text}\n\n"
        f"Seller's latest question: {question}"
    )


def _fallback(agent, question, context):
    """Data-grounded answer when the LLM is unavailable or out of quota."""
    if agent == "finance":
        s = context.get("summary", {})
        products = context.get("product_profitability", [])
        margin = s.get("profit_margin_pct", 0)
        points = [
            f"Revenue: {s.get('revenue', 0)}; expenses: {s.get('expenses', 0)}; product cost: {s.get('product_cost', 0)}.",
            f"Net profit: {s.get('net_profit', 0)} with a margin of {margin}%.",
        ]
        if any(word in question.lower() for word in ("margin", "profit", "pricing")):
            if margin >= 20:
                points.append(f"Your net margin of {margin}% is healthy; the bigger lever now is volume and expense control.")
            elif margin < 10:
                points.append(f"Your net margin of {margin}% is thin; pricing and product cost need immediate review.")
        if products:
            points.append(f"Weakest margin product: {products[0].get('product_name')} at {products[0].get('margin_pct')}%.")
        actions = ["Review pricing on the lowest-margin products.", "Trim the largest expense category before increasing ad spend."]
    elif agent == "marketing":
        products = context.get("products", [])
        weak = context.get("weak_conversion_products", [])
        points = [f"{len(products)} product listings reviewed."]
        if weak:
            points.append(f"Weak sales volume on: {', '.join(str(p.get('product_name')) for p in weak[:5])}.")
        actions = [
            "Rewrite titles with searchable keywords and a clear benefit in the first 60 characters.",
            "Test short-form video on Reels, TikTok and YouTube Shorts for the top 3 products.",
            "Run a retargeting campaign for visitors who abandoned carts.",
        ]
    elif agent == "inventory":
        low = context.get("low_stock", [])
        slow = context.get("slow_moving", [])
        points = [f"{context.get('tracked_items', 0)} inventory items are tracked.", f"{len(low)} items are at low-stock risk and {len(slow)} are slow-moving."]
        if low:
            points.append("Low stock: " + ", ".join(f"{i.get('product_name')} ({i.get('stock')} units)" for i in low[:5]))
        actions = ["Reorder the highest-velocity low-stock items first.", "Bundle or discount slow-moving stock instead of buying more."]
    elif agent == "customer":
        s = context.get("sentiment", {})
        points = [
            f"{s.get('total_reviews', 0)} reviews analysed, average rating {s.get('avg_rating', 0)}.",
            f"Sentiment: {s.get('positive', 0)} positive, {s.get('negative', 0)} negative, {s.get('neutral', 0)} neutral.",
        ]
        if s.get("top_complaints"):
            points.append("Top complaint: " + str(s["top_complaints"][0].get("topic")))
        actions = ["Reply publicly to negative reviews with a specific remedy.", "Fix the most-mentioned complaint before launching new campaigns."]
    elif agent == "analyst":
        s = context.get("summary", {})
        points = [
            f"Net margin is {s.get('profit_margin_pct', 0)}%.",
            f"{context.get('low_stock_count', 0)} stockout risks and {context.get('review_sentiment', {}).get('negative', 0)} negative reviews need attention.",
        ]
        actions = ["Fix margin leakage first, then stockouts, then review-driven quality issues.", "Re-run a full analysis to get an updated AI recommendation."]
    else:
        points = [
            f"Reconciled revenue: {context.get('computed_revenue', 0)}; expenses: {context.get('computed_expenses', 0)}.",
            "Missing data: " + (", ".join(context.get("missing_data", [])) or "none"),
        ]
        actions = ["Upload the missing CSV files to raise confidence.", "Check every figure against the source rows before sharing reports."]

    answer = (
        f"As your {AGENT_PROFILES[agent]['name']}, I focused on your question: {question}\n\n"
        + "\n".join(f"- {p}" for p in points)
        + "\n\nAdvanced AI reasoning is temporarily unavailable, so this answer is built directly from your uploaded data. "
        "Recommended next steps:\n"
        + "\n".join(f"- {a}" for a in actions)
    )
    return {"answer": answer, "key_points": points, "actions": actions}


def answer(agent: str, data: dict, seller_profile: dict, question: str, history=None, refresh: bool = False) -> dict:
    """Produce a detailed, domain-expert answer for one agent."""
    profile = AGENT_PROFILES[agent]
    context = build_context(agent, data, seller_profile)
    web_results = research(agent, question, seller_profile, refresh)
    web_context = web_search.format_results(web_results)
    history_text = format_history(history)

    result = None
    if llm.is_available(agent):
        prompt = build_prompt(agent, question, context, web_context, history_text, seller_profile)
        result = web_search.grounded_json(
            prompt,
            f"You are {profile['persona']}. Answer as a master of your field.",
            web_context=web_context,
            agent=agent,
        )

    ai_used = bool(result and result.get("answer"))
    if not ai_used:
        result = _fallback(agent, question, context)

    sources = [r.get("url") for r in web_results if r.get("url")]
    extra_sources = [s for s in (result.get("sources") or []) if isinstance(s, str) and s.startswith("http")]
    sources = list(dict.fromkeys(sources + extra_sources))

    status = llm.status(agent)
    return {
        "agent": agent,
        "agent_name": profile["name"],
        "question": question,
        "answer": str(result.get("answer", "")),
        "key_points": result.get("key_points") or [],
        "actions": result.get("actions") or [],
        "sources": sources[:12],
        "web_findings": web_results,
        "model": status.get("model"),
        "provider": (status.get("last_provider") or status.get("provider")) if ai_used else "rule-based",
        "fallback": None if ai_used else "rule-based",
        "ai_powered": ai_used,
    }
