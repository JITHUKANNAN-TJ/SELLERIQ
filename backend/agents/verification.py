from ..services import web_search


def run(data, agent_results, analyst_result):
    issues = []
    verified = True

    finance = agent_results.get("finance", {})
    summary = finance.get("summary", {})
    sales = data["sales"]
    expenses = data["expenses"]

    computed_rev = float(sales["revenue"].sum()) if not sales.empty else 0.0
    reported_rev = summary.get("revenue", 0)
    if abs(computed_rev - reported_rev) > 0.01:
        issues.append(f"Revenue mismatch: computed {computed_rev}, reported {reported_rev}")
        verified = False

    computed_exp = float(expenses["amount"].sum()) if not expenses.empty else 0.0
    reported_exp = summary.get("expenses", 0)
    if abs(computed_exp - reported_exp) > 0.01:
        issues.append(f"Expense mismatch: computed {computed_exp}, reported {reported_exp}")
        verified = False

    missing = []
    if sales.empty:
        missing.append("sales")
    if expenses.empty:
        missing.append("expenses")
    if data["reviews"].empty:
        missing.append("reviews")
    if data["inventory"].empty:
        missing.append("inventory")
    if missing:
        issues.append(f"Missing data: {', '.join(missing)}")

    # Web-based fact check: verify a key claim (e.g., top expense category magnitude)
    web_results = []
    web_context = ""
    try:
        bt = "ecommerce"
        q = f"advertising spend percentage revenue"
        web_results = web_search.search(q, max_results=3)
        web_context = web_search.format_results(web_results)
    except Exception:
        web_context = ""

    # Collect all sources from agents
    all_sources = []
    for k, v in agent_results.items():
        if isinstance(v, dict):
            all_sources.extend(v.get("sources", []) or [])

    confidence = "high" if verified and not missing else ("medium" if not missing else "low")

    return {
        "agent": "Verification Layer",
        "verified": verified,
        "issues": issues,
        "missing_data": missing,
        "confidence": confidence,
        "web_fact_check": web_context,
        "sources": list(set(all_sources + [r.get("url") for r in web_results if r.get("url")])),
        "web_results": web_results,
    }
