from ..services import llm, web_search


def listing_quality_score(name, category):
    score = 50
    reasons = []
    if not name:
        return 20, ["Missing product name"]
    if len(name) < 20:
        score -= 15
        reasons.append("Title too short")
    if len(name) > 80:
        score -= 10
        reasons.append("Title very long")
    words = name.lower().split()
    if len(words) < 4:
        score -= 10
        reasons.append("Few descriptive words")
    if not category:
        score -= 10
        reasons.append("No category")
    keywords = {"new", "premium", "cotton", "wireless", "waterproof", "organic", "pack", "set"}
    if any(k in words for k in keywords):
        score += 10
    score = max(0, min(100, score))
    return score, reasons


def run(data, seller_profile=None):
    products = data["products"]
    sales = data["sales"]
    findings = []
    listing_scores = []
    for _, p in products.iterrows():
        score, reasons = listing_quality_score(str(p.get("name", "")), str(p.get("category", "")))
        listing_scores.append({
            "product_id": p.get("product_id"),
            "product_name": p.get("name"),
            "score": score,
            "issues": reasons,
        })

    weak = []
    if not sales.empty:
        agg = sales.groupby("product_name")["quantity"].sum()
        avg_q = agg.mean() if len(agg) else 0
        for pname, q in agg.items():
            if q < avg_q * 0.5:
                weak.append({"product_name": pname, "quantity_sold": int(q)})

    # Web research
    bt = (seller_profile or {}).get("business_type", "general")
    web_results = []
    web_context = ""
    try:
        q1 = f"SEO keywords {bt}"
        q2 = f"{bt} listing optimization"
        q3 = f"{bt} marketing via reels short video"
        q4 = f"{bt} social media influencer marketing strategy"
        web_results = web_search.search_many([q1, q2, q3, q4], max_results=5)
        web_context = web_search.format_results(web_results)
    except Exception:
        web_context = ""

    keywords = ["buy online", "best price", "free shipping", "premium quality", "durable", "trending"]
    ai_suggestions = None
    marketing_styles = []
    if llm.is_available("marketing") and not products.empty:
        sample = products.head(20).to_dict(orient="records")
        prompt = (
            "You are a senior e-commerce marketing strategist and growth expert with deep expertise in SEO, paid social, "
            "short-form video (Reels/TikTok/Shorts), influencer marketing and conversion optimization. "
            "Given these products AND real-time web research, write deep expert-level marketing guidance: "
            "seo keyword clusters, listing positioning, campaign architectures, channel mix and conversion strategies. "
            "Return JSON with keys: seo_keywords (list of 8-12 keywords), listing_improvements (list of {product, suggestion}), "
            "campaign_ideas (list of strings), conversion_tips (list of strings), web_trends (list of strings), "
            "marketing_styles (list of {style, platform, action, expected_impact}).\n\n"
            f"Products: {sample}\nWeb research:\n{web_context}"
        )
        res = web_search.grounded_json(prompt, "E-commerce marketing and SEO specialist.", web_context=web_context, agent="marketing")
        if res:
            keywords = res.get("seo_keywords", keywords)
            ai_suggestions = res
            marketing_styles = res.get("marketing_styles") or []

    if not marketing_styles:
        marketing_styles = [
            {"style": "Short-form video (Reels / Shorts / TikTok)", "platform": "Instagram / TikTok / YouTube Shorts", "action": "Create short demo videos per product using trending audio", "expected_impact": "high reach"},
            {"style": "Influencer / creator collaboration", "platform": "Instagram / YouTube / blogs", "action": "Partner with niche micro-influencers for authentic reviews", "expected_impact": "medium"},
            {"style": "Email / SMS marketing", "platform": "Owned channels", "action": "Launch post-purchase follow-up sequences", "expected_impact": "medium"},
            {"style": "Paid social ads (Meta / Google)", "platform": "Facebook / Instagram / Google", "action": "Retarget cart abandoners with product creatives", "expected_impact": "medium"},
        ]

    findings.append(f"Analyzed {len(products)} product listings.")
    low_score = [l for l in listing_scores if l["score"] < 60]
    if low_score:
        findings.append(f"{len(low_score)} listing(s) have quality score below 60.")
    if weak:
        findings.append(f"{len(weak)} product(s) show weak sales volume.")
    if ai_suggestions:
        findings.append("AI generated SEO keywords and listing improvement suggestions using live web research.")
    if marketing_styles:
        findings.append(f"AI recommended marketing styles/channels: {', '.join(str(m.get('style', '')) for m in marketing_styles if m.get('style'))}.")

    sources = [r.get("url") for r in web_results if r.get("url")]

    return {
        "agent": "Marketing Agent",
        "listing_scores": listing_scores,
        "weak_conversion_products": weak,
        "suggested_keywords": keywords,
        "ai_suggestions": ai_suggestions,
        "marketing_styles": marketing_styles,
        "findings": findings,
        "web_findings": web_results,
        "sources": sources,
        "evidence": {"product_rows": len(products), "sales_rows": len(sales), "web_results": len(web_results)},
        "ai_powered": llm.is_available("marketing"),
    }
