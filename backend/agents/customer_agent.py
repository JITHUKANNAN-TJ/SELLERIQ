from ..services import analytics, llm


def run(data, seller_profile=None):
    reviews = data["reviews"]
    sentiment = analytics.review_sentiment(reviews)

    # Try real AI analysis
    ai_summary = None
    ai_complaints = None
    if llm.is_available() and not reviews.empty:
        sample = reviews.head(40).to_dict(orient="records")
        prompt = (
            "Analyze these e-commerce customer reviews. Return JSON with keys: "
            "overall_sentiment (positive/negative/mixed), summary (2-3 sentences), "
            "top_complaints (list of {topic, count, example}), "
            "positive_highlights (list of strings), recommendations (list of strings).\n\n"
            f"Reviews: {sample}"
        )
        res = llm.generate_json(prompt, "You are a customer intelligence analyst for e-commerce sellers.")
        if res:
            ai_summary = res.get("summary")
            ai_complaints = res.get("top_complaints")
            sentiment["ai_summary"] = ai_summary
            sentiment["ai_recommendations"] = res.get("recommendations", [])
            sentiment["positive_highlights"] = res.get("positive_highlights", [])
            if ai_complaints:
                sentiment["top_complaints"] = ai_complaints
            sentiment["ai_overall"] = res.get("overall_sentiment")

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

    result = {
        "agent": "Customer Agent",
        "sentiment": sentiment,
        "findings": findings,
        "evidence": {"review_rows": len(reviews)},
        "ai_powered": llm.is_available(),
    }
    return result
