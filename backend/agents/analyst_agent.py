from ..services import llm


def run(data, agent_results, seller_profile=None):
    finance = agent_results.get("finance", {})
    marketing = agent_results.get("marketing", {})
    inventory = agent_results.get("inventory", {})
    customer = agent_results.get("customer", {})

    summary = finance.get("summary", {})
    findings = []

    # Rule-based combined findings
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

    # AI synthesis
    ai_insight = None
    if llm.is_available():
        prompt = (
            "You are a business analyst for an e-commerce seller. Given these agent findings, "
            "write a concise (3-5 sentence) executive insight and 3 prioritized recommendations. "
            "Return JSON with keys: insight (string), recommendations (list of strings), priority (high/medium/low).\n\n"
            f"Finance: {finance.get('findings', [])}\n"
            f"Marketing: {marketing.get('findings', [])}\n"
            f"Inventory: {inventory.get('findings', [])}\n"
            f"Customer: {customer.get('findings', [])}\n"
            f"Summary: {summary}"
        )
        res = llm.generate_json(prompt, "Cross-functional e-commerce business analyst.")
        if res:
            ai_insight = res.get("insight")
            ai_recs = res.get("recommendations", [])
            if ai_recs:
                findings = findings + [f"AI recommendation: {r}" for r in ai_recs]

    insight = ai_insight or ("Business performance needs attention across multiple areas." if len(findings) >= 2 else "Business is relatively stable.")

    return {
        "agent": "Business Analyst",
        "insight": insight,
        "combined_findings": findings,
        "ai_recommendations": (res.get("recommendations", []) if (llm.is_available() and 'res' in locals() and res) else []),
        "evidence": {"agents_considered": list(agent_results.keys())},
        "ai_powered": llm.is_available(),
    }
