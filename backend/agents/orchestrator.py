import asyncio
from . import finance_agent, marketing_agent, inventory_agent, customer_agent, analyst_agent, verification
from ..services import llm


AGENT_MAP = {
    "finance": finance_agent,
    "marketing": marketing_agent,
    "inventory": inventory_agent,
    "customer": customer_agent,
}


def select_agents(question: str, seller_profile: dict):
    # Try LLM-based routing first
    if llm.is_available():
        try:
            prompt = (
                "You are an orchestrator for an e-commerce AI workforce. Given the seller's question, "
                "decide which specialist agents are needed. Agents available: finance, marketing, inventory, "
                "customer. Return JSON: {\"agents\": [list of agent keys], \"reason\": string}.\n\n"
                f"Question: {question}\nSeller profile: {seller_profile}"
            )
            res = llm.generate_json(prompt, "Orchestrator for e-commerce AI workforce.", agent="orchestrator")
            if res and isinstance(res.get("agents"), list):
                sel = [a for a in res["agents"] if a in ("finance", "marketing", "inventory", "customer")]
                if sel:
                    selected = set(sel)
                    # personalization
                    bt = (seller_profile or {}).get("business_type", "").lower()
                    if bt in ("clothing", "apparel", "fashion"):
                        selected.update(["marketing", "inventory", "customer"])
                    elif bt in ("electronics",):
                        selected.update(["finance", "customer", "inventory"])
                    elif bt in ("handmade",):
                        selected.update(["marketing", "finance"])
                    elif bt in ("grocery",):
                        selected.update(["inventory", "finance", "customer"])
                    return sorted(selected)
        except Exception:
            pass
    # Fallback keyword routing
    q = (question or "").lower()
    selected = set()
    if any(k in q for k in ["profit", "revenue", "cost", "margin", "money", "finance"]):
        selected.update(["finance", "marketing", "customer", "inventory"])
    if any(k in q for k in ["stock", "inventory", "reorder"]):
        selected.add("inventory")
    if any(k in q for k in ["review", "customer", "complaint", "return"]):
        selected.add("customer")
    if any(k in q for k in ["marketing", "listing", "ads", "campaign", "seo"]):
        selected.add("marketing")
    if not selected:
        selected = {"finance", "customer", "inventory", "marketing"}
    bt = (seller_profile or {}).get("business_type", "").lower()
    if bt in ("clothing", "apparel", "fashion"):
        selected.update(["marketing", "inventory", "customer"])
    elif bt in ("electronics",):
        selected.update(["finance", "customer", "inventory"])
    elif bt in ("handmade",):
        selected.update(["marketing", "finance"])
    elif bt in ("grocery",):
        selected.update(["inventory", "finance", "customer"])
    return sorted(selected)


def run(question, data, seller_profile=None):
    # Comprehensive coverage: Ask SELLERIQ answers any seller question by running the
    # full specialist suite before the analyst synthesizes the final answer.
    selected = ["finance", "marketing", "inventory", "customer"]
    agent_results = {}
    # run selected agents (parallel-ish; sync but ordered)
    for key in selected:
        mod = AGENT_MAP[key]
        cross = {}
        if key == "inventory":
            fin = agent_results.get("finance")
            if fin:
                cross["low_margin_products"] = fin.get("low_margin_products") or []
            mkt = agent_results.get("marketing")
            if mkt and isinstance(mkt.get("ai_suggestions"), dict):
                cross["ai_recommendations"] = mkt.get("ai_suggestions", {}).get("listing_improvements", []) or []
            agent_results[key] = mod.run(data, seller_profile, cross)
        else:
            agent_results[key] = mod.run(data, seller_profile)

    analyst = analyst_agent.run(data, agent_results, seller_profile)
    agent_results["analyst"] = analyst

    # Integrate analyst recommendations into the inventory action plan
    inv_res = agent_results.get("inventory")
    analyst_recs = analyst.get("ai_recommendations") or []
    if inv_res is not None and analyst_recs:
        inv_res["recommendations"] = list(inv_res.get("recommendations") or []) + list(analyst_recs)
        inv_res["findings"].append(f"{len(analyst_recs)} AI recommendation(s) integrated into the inventory action plan.")

    ver = verification.run(data, agent_results, analyst)
    agent_results["verification"] = ver

    # build unified response
    all_findings = []
    all_sources = []
    for k, v in agent_results.items():
        if isinstance(v, dict) and "findings" in v:
            all_findings.extend(v["findings"])
        if isinstance(v, dict):
            all_sources.extend(v.get("sources", []) or [])

    return {
        "question": question,
        "selected_agents": selected,
        "agent_results": agent_results,
        "analyst": analyst,
        "verification": ver,
        "findings": all_findings,
        "sources": list(set(all_sources)),
        "ai_powered": llm.is_available("analyst"),
    }
