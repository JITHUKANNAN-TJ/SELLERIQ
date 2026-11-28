import pandas as pd


def total_revenue(sales_df: pd.DataFrame) -> float:
    if sales_df.empty:
        return 0.0
    return float(sales_df["revenue"].sum())


def total_expenses(expenses_df: pd.DataFrame) -> float:
    if expenses_df.empty:
        return 0.0
    return float(expenses_df["amount"].sum())


def profit_summary(sales_df, expenses_df, products_df):
    rev = total_revenue(sales_df)
    exp = total_expenses(expenses_df)
    # product cost estimate from products cost * quantity sold
    cost = 0.0
    if not sales_df.empty and not products_df.empty:
        merged = sales_df.merge(products_df[["product_id", "cost"]], on="product_id", how="left")
        merged["cost"] = merged["cost"].fillna(0)
        merged["qty_cost"] = merged["cost"] * merged["quantity"]
        cost = float(merged["qty_cost"].sum())
    gross = rev - cost
    net = rev - exp - cost
    margin = (net / rev * 100) if rev else 0.0
    return {
        "revenue": round(rev, 2),
        "expenses": round(exp, 2),
        "product_cost": round(cost, 2),
        "gross_profit": round(gross, 2),
        "net_profit": round(net, 2),
        "profit_margin_pct": round(margin, 2),
    }


def product_profitability(sales_df, products_df):
    if sales_df.empty:
        return []
    agg = sales_df.groupby(["product_id", "product_name"]).agg(
        quantity=("quantity", "sum"), revenue=("revenue", "sum")
    ).reset_index()
    if not products_df.empty:
        agg = agg.merge(products_df[["product_id", "cost", "price"]], on="product_id", how="left")
    else:
        agg["cost"] = 0
        agg["price"] = 0
    agg["cost"] = agg["cost"].fillna(0)
    agg["total_cost"] = agg["cost"] * agg["quantity"]
    agg["profit"] = agg["revenue"] - agg["total_cost"]
    agg["margin_pct"] = agg.apply(lambda r: (r["profit"] / r["revenue"] * 100) if r["revenue"] else 0.0, axis=1)
    out = []
    for _, r in agg.iterrows():
        out.append({
            "product_id": r["product_id"],
            "product_name": r["product_name"],
            "quantity_sold": int(r["quantity"]),
            "revenue": round(float(r["revenue"]), 2),
            "cost": round(float(r["total_cost"]), 2),
            "profit": round(float(r["profit"]), 2),
            "margin_pct": round(float(r["margin_pct"]), 2),
        })
    return sorted(out, key=lambda x: x["profit"])


def expense_breakdown(expenses_df):
    if expenses_df.empty:
        return {}
    g = expenses_df.groupby("category")["amount"].sum()
    return {k: round(float(v), 2) for k, v in g.items()}


def inventory_status(inventory_df, sales_df):
    # compute avg daily sales per product from sales
    avg_daily = {}
    if not sales_df.empty:
        # assume data covers ~30 days; simple
        g = sales_df.groupby("product_id")["quantity"].sum()
        for pid, q in g.items():
            avg_daily[pid] = q / 30.0
    low = []
    slow = []
    for _, r in inventory_df.iterrows():
        pid = r["product_id"]
        stock = int(r["stock"])
        reorder = int(r["reorder_level"])
        daily = avg_daily.get(pid, 0)
        days_left = (stock / daily) if daily > 0 else float("inf")
        if stock <= reorder or (daily > 0 and days_left < 7):
            low.append({"product_id": pid, "product_name": r["product_name"], "stock": stock,
                        "avg_daily_sales": round(daily, 2), "days_left": (round(days_left, 1) if days_left != float("inf") else None)})
        if daily == 0 or (daily > 0 and days_left > 60):
            slow.append({"product_id": pid, "product_name": r["product_name"], "stock": stock,
                         "avg_daily_sales": round(daily, 2)})
    return {"low_stock": low, "slow_moving": slow}


def review_sentiment(reviews_df):
    positive_words = {"good", "great", "excellent", "love", "amazing", "nice", "perfect", "happy", "best", "quality"}
    negative_words = {"bad", "poor", "terrible", "worst", "disappointed", "broken", "late", "small", "issue", "problem", "wrong", "defect", "return"}
    pos = neg = neu = 0
    complaints = {}
    for _, r in reviews_df.iterrows():
        text = str(r["text"]).lower()
        p = sum(1 for w in positive_words if w in text)
        n = sum(1 for w in negative_words if w in text)
        if p > n:
            pos += 1
        elif n > p:
            neg += 1
        else:
            neu += 1
        # categorize complaint keywords
        for kw in ["size", "shipping", "delivery", "quality", "price", "color", "material", "packaging"]:
            if kw in text and n > 0:
                complaints[kw] = complaints.get(kw, 0) + 1
    avg_rating = float(reviews_df["rating"].mean()) if not reviews_df.empty else 0.0
    top_complaints = sorted(complaints.items(), key=lambda x: -x[1])
    return {
        "total_reviews": len(reviews_df),
        "positive": pos, "negative": neg, "neutral": neu,
        "avg_rating": round(avg_rating, 2),
        "top_complaints": [{"topic": k, "count": v} for k, v in top_complaints[:5]],
    }
