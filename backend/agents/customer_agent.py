from ..services import analytics, llm, web_search


def run(data, seller_profile=None):
    reviews = data["reviews"]
    sentiment = analytics.review_sentiment(reviews)

    bt = (seller_profile or {}).get("business_type", "general")
    # Web research: external reviews/complaints for similar products
    web_results = []
    web_context = ""
    try:
        q1 = f"{bt} product returns complaints"
        q2 = f"{bt} product quality issues"
        web_results = web_search.search_many([q1, q2], max_results=4)
        web_context = web_search.format_results(web_results)
    except Exception:
        web_context = ""

    ai_summary = None
    ai_complaints = None
    if llm.is_available("customer") and not reviews.empty:
        sample = reviews.head(40).to_dict(orient="records")
        prompt = (
            "You are a senior customer intelligence and behavioral-economics expert for e-commerce sellers, "
            "with deep expertise in review analytics, sentiment, complaint patterns and customer psychology. "
            "Given these reviews AND real-time web research, provide a deep expert-level customer intelligence report: "
            "overall sentiment, root causes, actionable remedies and market comparison insights. "
            "Return JSON with keys: overall_sentiment (positive/negative/mixed), summary (2-3 sentences), "
            "top_complaints (list of {topic, count, example}), positive_highlights (list of strings), "
            "recommendations (list of strings), external_insights (list of strings comparing to market).\n\n"
            f"Reviews: {sample}\nWeb research:\n{web_context}"
        )
        res = web_search.grounded_json(prompt, "You are a customer intelligence analyst for e-commerce sellers.", web_context=web_context, agent="customer")
        if res:
            ai_summary = res.get("summary")
            ai_complaints = res.get("top_complaints")
            sentiment["ai_summary"] = ai_summary
            sentiment["ai_recommendations"] = res.get("recommendations", [])
            sentiment["positive_highlights"] = res.get("positive_highlights", [])
            if ai_complaints:
                sentiment["top_complaints"] = ai_complaints
            sentiment["ai_overall"] = res.get("overall_sentiment")
            sentiment["external_insights"] = res.get("external_insights", [])

    findings = []
    findings.append(f"Analyzed {sentiment['total_reviews']} reviews (avg rating {sentiment['avg_rating']}).")
    findings.append(f"Sentiment: {sentiment['positive']} positive, {sentiment['negative']} negative, {sentiment['neutral']} neutral.")
    if sentiment.get("ai_summary"):
        findings.append(f"AI summary: {sentiment['ai_summary']}")
    elif sentiment["top_complaints"]:
        top = sentiment["top_complaints"][0]
        name = top.get("topic") if isinstance(top, dict) else top[0]
        cnt = top.get("count") if isinstance(top, dict) else top[1]
        findings.append(f"Top complaint topic: {name} ({cnt} mentions).")
    for w in sentiment.get("external_insights", []) or []:
        findings.append(f"Web insight: {w}")

    sources = [r.get("url") for r in web_results if r.get("url")]

    return {
        "agent": "Customer Agent",
        "sentiment": sentiment,
        "findings": findings,
        "web_findings": web_results,
        "sources": sources,
        "evidence": {"review_rows": len(reviews), "web_results": len(web_results)},
        "ai_powered": llm.is_available("customer"),
    }
