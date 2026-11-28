def run(data, agent_results, seller_profile=None):
    finance = agent_results.get("finance", {})
    marketing = agent_results.get("marketing", {})
    inventory = agent_results.get("inventory", {})
    customer = agent_results.get("customer", {})

    summary = finance.get("summary", {})
    findings = []

    # Combine signals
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

    # cross-functional insight
    insight = "Business performance needs attention across multiple areas." if len(findings) >= 2 else "Business is relatively stable."

    return {
        "agent": "Business Analyst",
        "insight": insight,
        "combined_findings": findings,
        "evidence": {
            "agents_considered": list(agent_results.keys()),
        },
    }
