from ..services import analytics, llm, web_search


def run(data, seller_profile=None):
    sales = data["sales"]
    expenses = data["expenses"]
    products = data["products"]
    summary = analytics.profit_summary(sales, expenses, products)
    products_profit = analytics.product_profitability(sales, products)
    breakdown = analytics.expense_breakdown(expenses)

    findings = []
    findings.append(f"Total revenue: {summary['revenue']}")
    findings.append(f"Total expenses: {summary['expenses']}")
    findings.append(f"Product cost: {summary['product_cost']}")
    findings.append(f"Net profit: {summary['net_profit']} (margin {summary['profit_margin_pct']}%)")

    low_margin = [p for p in products_profit if p["margin_pct"] < 15]
    if low_margin:
        findings.append(f"{len(low_margin)} product(s) have margin below 15%: " + ", ".join(p["product_name"] for p in low_margin))

    if breakdown:
        top_cat = max(breakdown, key=lambda k: breakdown[k])
        findings.append(f"Largest expense category: {top_cat} ({breakdown[top_cat]})")

    # Web research
    bt = (seller_profile or {}).get("business_type", "general")
    web_results = []
    web_context = ""
    try:
        q1 = f"{bt} profit margin benchmark"
        q2 = f"{bt} advertising cost per acquisition"
        web_results = web_search.search_many([q1, q2], max_results=4)
        web_context = web_search.format_results(web_results)
    except Exception:
        web_context = ""

    ai_narrative = None
    if llm.is_available("finance"):
        prompt = (
            "You are a senior financial analyst and e-commerce CFO with deep expertise in unit economics, margin analysis and retail finance. "
            "Given these financial findings AND real-time web research, write a deep expert-level narrative explaining the profitability situation, "
            "margin drivers, unit economics and cash flow implications, and 2-4 actionable expert suggestions. "
            "Reference web research where relevant. Return JSON with keys: "
            "narrative (string), suggestions (list of strings), web_insights (list of strings).\n\n"
            f"Findings: {findings}\nSummary: {summary}\nWeb research:\n{web_context}"
        )
        res = web_search.grounded_json(prompt, "E-commerce financial analyst.", web_context=web_context, agent="finance")
        if res:
            ai_narrative = res.get("narrative")
            findings = findings + [f"AI suggestion: {s}" for s in res.get("suggestions", [])]
            for w in res.get("web_insights", []) or []:
                findings.append(f"Web insight: {w}")

    sources = [r.get("url") for r in web_results if r.get("url")]

    return {
        "agent": "Finance Agent",
        "summary": summary,
        "product_profitability": products_profit,
        "expense_breakdown": breakdown,
        "low_margin_products": low_margin,
        "findings": findings,
        "ai_narrative": ai_narrative,
        "web_findings": web_results,
        "sources": sources,
        "evidence": {
            "sales_rows": len(sales),
            "expense_rows": len(expenses),
            "product_rows": len(products),
            "web_results": len(web_results),
        },
        "ai_powered": llm.is_available("finance"),
    }
