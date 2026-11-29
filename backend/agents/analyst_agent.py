from ..services import llm, web_search


def run(data, agent_results, seller_profile=None):
    finance = agent_results.get("finance", {})
    marketing = agent_results.get("marketing", {})
    inventory = agent_results.get("inventory", {})
    customer = agent_results.get("customer", {})

    summary = finance.get("summary", {})
    findings = []

    net = summary.get("net_profit", 0)
    margin = summary.get("profit_margin_pct", 0)
    if margin < 10:
        findings.append("Net profit margin is low; pricing/cost review recommended.")
    if finance.get("low_margin_products"):
        findings.append(f"{len(finance['low_margin_products'])} product(s) drag profitability.")
    if customer.get("sentiment", {}).get("negative", 0) > customer.get("sentiment", {}).get("positive", 0):
        findings.append("Negative reviews outweigh positive ones; investigate product quality.")
    if inventory.get("low_stock"):
        findings.append("Stockout risk on popular items may be hurting sales.")
    if marketing.get("weak_conversion_products"):
        findings.append("Some products convert poorly; listing/price improvements may help.")

    # Web research
    bt = (seller_profile or {}).get("business_type", "general")
    web_results = []
    web_context = ""
    try:
        q1 = f"{bt} market trends"
        q2 = f"online retail growth forecast"
        web_results = web_search.search_many([q1, q2], max_results=4)
        web_context = web_search.format_results(web_results)
    except Exception:
        web_context = ""

    ai_insight = None
    ai_recs = []
    if llm.is_available("analyst"):
        prompt = (
            "You are a senior cross-functional business analyst and e-commerce strategist with deep expertise in "
            "business intelligence, market research and executive decision-making. "
            "Given these agent findings AND real-time web research, write a deep expert-level executive insight and "
            "3 prioritized recommendations with expected impact. "
            "Return JSON with keys: insight (string), recommendations (list of strings), priority (high/medium/low), "
            "market_trends (list of strings), opportunities (list of strings).\n\n"
            f"Finance: {finance.get('findings', [])}\n"
            f"Marketing: {marketing.get('findings', [])}\n"
            f"Inventory: {inventory.get('findings', [])}\n"
            f"Customer: {customer.get('findings', [])}\n"
            f"Summary: {summary}\nWeb research:\n{web_context}"
        )
        res = web_search.grounded_json(prompt, "Cross-functional e-commerce business analyst.", web_context=web_context, agent="analyst")
        if res:
            ai_insight = res.get("insight")
            ai_recs = res.get("recommendations", [])
            if ai_recs:
                findings = findings + [f"AI recommendation: {r}" for r in ai_recs]
            for t in res.get("market_trends", []) or []:
                findings.append(f"Market trend: {t}")
            for o in res.get("opportunities", []) or []:
                findings.append(f"Opportunity: {o}")

    insight = ai_insight or ("Business performance needs attention across multiple areas." if len(findings) >= 2 else "Business is relatively stable.")

    sources = [r.get("url") for r in web_results if r.get("url")]

    return {
        "agent": "Business Analyst",
        "insight": insight,
        "combined_findings": findings,
        "ai_recommendations": ai_recs,
        "market_trends": (res.get("market_trends", []) if (llm.is_available("analyst") and 'res' in locals() and res) else []),
        "opportunities": (res.get("opportunities", []) if (llm.is_available("analyst") and 'res' in locals() and res) else []),
        "web_findings": web_results,
        "sources": sources,
        "evidence": {"agents_considered": list(agent_results.keys()), "web_results": len(web_results)},
        "ai_powered": llm.is_available("analyst"),
    }
