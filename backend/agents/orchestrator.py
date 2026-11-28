import asyncio
from . import finance_agent, marketing_agent, inventory_agent, customer_agent, analyst_agent, verification


AGENT_MAP = {
    "finance": finance_agent,
    "marketing": marketing_agent,
    "inventory": inventory_agent,
    "customer": customer_agent,
}


def select_agents(question: str, seller_profile: dict):
    q = (question or "").lower()
    selected = set()
    # always consider finance + customer for profit questions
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
    # personalization by business type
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
    selected = select_agents(question, seller_profile or {})
    agent_results = {}
    # run selected agents (parallel-ish; sync but ordered)
    for key in selected:
        mod = AGENT_MAP[key]
        agent_results[key] = mod.run(data, seller_profile)

    analyst = analyst_agent.run(data, agent_results, seller_profile)
    agent_results["analyst"] = analyst

    ver = verification.run(data, agent_results, analyst)
    agent_results["verification"] = ver

    # build unified response
    all_findings = []
    for k, v in agent_results.items():
        if isinstance(v, dict) and "findings" in v:
            all_findings.extend(v["findings"])

    return {
        "question": question,
        "selected_agents": selected,
        "agent_results": agent_results,
        "analyst": analyst,
        "verification": ver,
        "findings": all_findings,
    }
