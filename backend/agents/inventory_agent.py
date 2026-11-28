from ..services import analytics


def run(data, seller_profile=None):
    inventory = data["inventory"]
    sales = data["sales"]
    status = analytics.inventory_status(inventory, sales)
    findings = []
    findings.append(f"Tracked {len(inventory)} inventory items.")
    if status["low_stock"]:
        findings.append(f"{len(status['low_stock'])} product(s) at low stock / stockout risk.")
    if status["slow_moving"]:
        findings.append(f"{len(status['slow_moving'])} product(s) are slow-moving.")

    # reorder suggestions
    suggestions = []
    for item in status["low_stock"]:
        suggestions.append({
            "product_id": item["product_id"],
            "product_name": item["product_name"],
            "suggested_reorder_qty": max(10, int((item.get("avg_daily_sales") or 1) * 14)),
        })

    return {
        "agent": "Inventory Agent",
        "low_stock": status["low_stock"],
        "slow_moving": status["slow_moving"],
        "reorder_suggestions": suggestions,
        "findings": findings,
        "evidence": {"inventory_rows": len(inventory), "sales_rows": len(sales)},
    }
