from typing import TypedDict, Dict, Any
from langgraph.graph import StateGraph, END
from ..agents import orchestrator as orch
from ..services import data_processor


class SellerState(TypedDict, total=False):
    seller_id: int
    question: str
    profile: dict
    data: dict
    agent_results: dict
    analyst: dict
    verification: dict
    final: dict


def load_data_node(state: SellerState) -> SellerState:
    from ..database import SessionLocal
    from ..database import models
    db = SessionLocal()
    try:
        data = data_processor.load_seller_data(db, state["seller_id"])
        seller = db.query(models.Seller).filter(models.Seller.id == state["seller_id"]).first()
        profile = {}
        if seller:
            profile = {
                "business_type": seller.business_type,
                "goals": seller.goals,
                "challenges": seller.challenges,
            }
        state["data"] = data
        state["profile"] = profile
    finally:
        db.close()
    return state


def analyze_node(state: SellerState) -> SellerState:
    result = orch.run(state.get("question", ""), state["data"], state.get("profile", {}))
    state["agent_results"] = result["agent_results"]
    state["analyst"] = result["analyst"]
    state["verification"] = result["verification"]
    state["final"] = {
        "question": state.get("question"),
        "selected_agents": result["selected_agents"],
        "findings": result["findings"],
        "analyst": result["analyst"],
        "verification": result["verification"],
        "agent_results": result["agent_results"],
        "sources": result.get("sources", []),
        "ai_powered": result.get("ai_powered", False),
    }
    return state


def build_workflow():
    g = StateGraph(SellerState)
    g.add_node("load_data", load_data_node)
    g.add_node("analyze", analyze_node)
    g.set_entry_point("load_data")
    g.add_edge("load_data", "analyze")
    g.add_edge("analyze", END)
    return g.compile()


_workflow = None


def get_workflow():
    global _workflow
    if _workflow is None:
        _workflow = build_workflow()
    return _workflow


def run_workflow(seller_id: int, question: str):
    wf = get_workflow()
    state = {"seller_id": seller_id, "question": question}
    return wf.invoke(state)
