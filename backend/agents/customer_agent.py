from ..services import analytics


def run(data, seller_profile=None):
    reviews = data["reviews"]
    sentiment = analytics.review_sentiment(reviews)
    findings = []
    findings.append(f"Analyzed {sentiment['total_reviews']} reviews (avg rating {sentiment['avg_rating']}).")
    findings.append(f"Sentiment: {sentiment['positive']} positive, {sentiment['negative']} negative, {sentiment['neutral']} neutral.")
    if sentiment["top_complaints"]:
        top = sentiment["top_complaints"][0]
        findings.append(f"Top complaint topic: {top['topic']} ({top['count']} mentions).")

    return {
        "agent": "Customer Agent",
        "sentiment": sentiment,
        "findings": findings,
        "evidence": {"review_rows": len(reviews)},
    }
