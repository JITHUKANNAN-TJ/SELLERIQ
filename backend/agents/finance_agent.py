from ..services import analytics, llm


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

    # AI narrative
    ai_narrative = None
    if llm.is_available():
        prompt = (
            "You are a financial analyst. Given these financial findings, write a 3-4 sentence narrative "
            "explaining the profitability situation and 2-3 actionable suggestions. Return JSON with keys: "
            "narrative (string), suggestions (list of strings).\n\n"
            f"Findings: {findings}\nSummary: {summary}"
        )
        res = llm.generate_json(prompt, "E-commerce financial analyst.")
        if res:
            ai_narrative = res.get("narrative")
            findings = findings + [f"AI suggestion: {s}" for s in res.get("suggestions", [])]

    return {
        "agent": "Finance Agent",
        "summary": summary,
        "product_profitability": products_profit,
        "expense_breakdown": breakdown,
        "low_margin_products": low_margin,
        "findings": findings,
        "ai_narrative": ai_narrative,
        "evidence": {
            "sales_rows": len(sales),
            "expense_rows": len(expenses),
            "product_rows": len(products),
        },
        "ai_powered": llm.is_available(),
    }
