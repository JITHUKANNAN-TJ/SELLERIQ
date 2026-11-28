def run(data, agent_results, analyst_result):
    issues = []
    verified = True

    finance = agent_results.get("finance", {})
    summary = finance.get("summary", {})
    sales = data["sales"]
    expenses = data["expenses"]

    # recompute revenue independently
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

    # check missing data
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

    # conflicting signals check
    customer = agent_results.get("customer", {}).get("sentiment", {})
    if customer.get("negative", 0) > 0 and finance.get("summary", {}).get("net_profit", 0) > 0:
        # not necessarily conflict, just note
        pass

    confidence = "high" if verified and not missing else ("medium" if not missing else "low")

    return {
        "agent": "Verification Layer",
        "verified": verified,
        "issues": issues,
        "missing_data": missing,
        "confidence": confidence,
    }
