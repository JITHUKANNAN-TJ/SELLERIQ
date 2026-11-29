from ..services import analytics, llm, web_search


def run(data, seller_profile=None, cross_context: dict = None):
    inventory = data["inventory"]
    sales = data["sales"]
    status = analytics.inventory_status(inventory, sales)
    findings = []
    findings.append(f"Tracked {len(inventory)} inventory items.")
    if status["low_stock"]:
        findings.append(f"{len(status['low_stock'])} product(s) at low stock / stockout risk.")
    if status["slow_moving"]:
        findings.append(f"{len(status['slow_moving'])} product(s) are slow-moving.")

    low_margin = (cross_context or {}).get("low_margin_products") or []
    low_margin_names = {str(p.get("product_name") or "") for p in low_margin if isinstance(p, dict)}

    suggestions = []
    for item in status["low_stock"]:
        qty = max(10, int((item.get("avg_daily_sales") or 1) * 14))
        note = ""
        if low_margin and str(item.get("product_name") or "") in low_margin_names:
            note = f" (margin risk {item.get('margin_pct')}% — prioritize promo/bundle before bulk reorder)"
        suggestions.append({
            "product_id": item["product_id"],
            "product_name": item["product_name"],
            "suggested_reorder_qty": qty,
            "note": note,
        })

    ai_recommendations = list((cross_context or {}).get("ai_recommendations") or [])
    for r in ai_recommendations:
        findings.append(f"AI recommendation: {r}")

    # Web research
    bt = (seller_profile or {}).get("business_type", "general")
    web_results = []
    web_context = ""
    try:
        q1 = f"wholesale suppliers {bt}"
        q2 = f"{bt} seasonal demand"
        web_results = web_search.search_many([q1, q2], max_results=4)
        web_context = web_search.format_results(web_results)
    except Exception:
        web_context = ""

    ai_insights = None
    if llm.is_available("inventory"):
        cross_ctx = ""
        if low_margin:
            cross_ctx = f"Cross-agent context - products with low profit margin (from finance): {low_margin}\n"
        prompt = (
            "You are a senior supply-chain and e-commerce operations expert with deep expertise in inventory "
            "forecasting, reorder economics, safety stock and supplier negotiation. "
            "Given the inventory status, real-time web research AND cross-agent context, provide expert-level "
            "reorder advice, demand forecast and supplier guidance. "
            "Return JSON with keys: reorder_advice (list of strings), supplier_tips (list of strings), "
            "demand_forecast (string), web_insights (list of strings).\n\n"
            f"Low stock: {status['low_stock']}\nSlow moving: {status['slow_moving']}\nCross-agent context:\n{cross_ctx}"
            f"Web research:\n{web_context}"
        )
        res = web_search.grounded_json(prompt, "E-commerce inventory and operations analyst.", web_context=web_context, agent="inventory")
        if res:
            ai_insights = res
            for r in res.get("web_insights", []) or []:
                findings.append(f"Web insight: {r}")

    sources = [r.get("url") for r in web_results if r.get("url")]

    return {
        "agent": "Inventory Agent",
        "low_stock": status["low_stock"],
        "slow_moving": status["slow_moving"],
        "reorder_suggestions": suggestions,
        "ai_insights": ai_insights,
        "recommendations": ai_recommendations,
        "findings": findings,
        "web_findings": web_results,
        "sources": sources,
        "evidence": {"inventory_rows": len(inventory), "sales_rows": len(sales), "web_results": len(web_results)},
        "ai_powered": llm.is_available("inventory"),
    }
