from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db, models
from ..database import db as dbmod
from .schemas import SellerOnboard, AnalyzeRequest, ApprovalRequest, WebResearchRequest, AgentChatRequest
from ..services import data_processor
from ..workflows import seller_workflow
import json

router = APIRouter()


@router.post("/onboard")
def onboard(payload: SellerOnboard, db: Session = Depends(get_db)):
    seller = models.Seller(
        name=payload.name,
        business_type=payload.business_type,
        sales_channels=payload.sales_channels,
        goals=payload.goals,
        challenges=payload.challenges,
        report_frequency=payload.report_frequency,
        automation_level=payload.automation_level,
        user_id=payload.user_id,
    )
    db.add(seller)
    db.commit()
    db.refresh(seller)
    return {"seller_id": seller.id, "name": seller.name}


@router.post("/upload/{seller_id}")
async def upload(seller_id: int, file_type: str = Form("auto"), mapping: str = Form(None), preview: bool = Form(False), file: UploadFile = File(...), db: Session = Depends(get_db)):
    seller = db.query(models.Seller).filter(models.Seller.id == seller_id).first()
    if not seller:
        raise HTTPException(404, "Seller not found")
    content = await file.read()
    df = data_processor.read_csv_bytes(content, file.filename)
    # auto-map columns
    auto_mapping = data_processor.auto_map_columns(df)
    if mapping:
        try:
            import json
            m = json.loads(mapping)
            auto_mapping.update(m)
        except Exception:
            pass
    df = data_processor.apply_mapping(df, auto_mapping)
    # detect type
    ft = file_type.lower()
    if ft == "auto":
        ft = data_processor.detect_file_type(df)
    if ft not in data_processor.INGESTERS:
        raise HTTPException(400, f"Unknown file type: {ft}")
    validation = data_processor.validate_rows(df, ft)
    preview_info = data_processor.preview_dataframe(df, ft, None)
    if preview:
        return {
            "file_type": ft,
            "detected_type": data_processor.detect_file_type(df),
            "columns": list(df.columns),
            "mapping": auto_mapping,
            "row_count": len(df),
            "preview": df.head(8).fillna("").to_dict(orient="records"),
            "issues": validation,
            "issue_count": len(validation),
        }
    # ingest
    # drop rows with missing required fields? We'll ingest all but report issues
    n = data_processor.INGESTERS[ft](db, seller_id, df)
    return {"file_type": ft, "rows_ingested": n, "issues": validation, "issue_count": len(validation)}


@router.get("/templates/{file_type}")
def template(file_type: str):
    import io, csv
    templates = {
        "sales": (["order_id", "product_id", "product_name", "quantity", "revenue", "date"], [["O1", "P1", "Cotton T-Shirt", "2", "900", "2026-10-01"]]),
        "expenses": (["category", "amount", "date", "description"], [["advertising", "5000", "2026-10-01", "Facebook ads"]]),
        "inventory": (["product_id", "product_name", "stock", "reorder_level"], [["P1", "Cotton T-Shirt", "12", "20"]]),
        "reviews": (["product_id", "product_name", "rating", "text", "date"], [["P1", "Cotton T-Shirt", "4", "Good quality", "2026-10-01"]]),
        "products": (["product_id", "name", "category", "cost", "price"], [["P1", "Cotton T-Shirt", "Apparel", "200", "450"]]),
    }
    if file_type not in templates:
        raise HTTPException(400, "Unknown type")
    headers, rows = templates[file_type]
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(headers)
    for r in rows:
        w.writerow(r)
    from fastapi.responses import StreamingResponse
    return StreamingResponse(iter([buf.getvalue()]), media_type="text/csv", headers={"Content-Disposition": f"attachment; filename={file_type}_template.csv"})


@router.post("/load-sample/{seller_id}")
def load_sample(seller_id: int, db: Session = Depends(get_db)):
    seller = db.query(models.Seller).filter(models.Seller.id == seller_id).first()
    if not seller:
        raise HTTPException(404, "Seller not found")
    import os, pandas as pd
    base = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "sample_data")
    counts = {}
    for ft, fn in [("products", "products.csv"), ("sales", "sales.csv"), ("expenses", "expenses.csv"), ("inventory", "inventory.csv"), ("reviews", "reviews.csv")]:
        path = os.path.join(base, fn)
        if not os.path.exists(path):
            continue
        df = pd.read_csv(path)
        n = data_processor.INGESTERS[ft](db, seller_id, df)
        counts[ft] = n
    return {"loaded": counts}


@router.post("/manual/{seller_id}")
def manual_entry(seller_id: int, file_type: str = Form(...), payload: str = Form(...), db: Session = Depends(get_db)):
    import json
    import pandas as pd
    seller = db.query(models.Seller).filter(models.Seller.id == seller_id).first()
    if not seller:
        raise HTTPException(404, "Seller not found")
    data = json.loads(payload)
    df = pd.DataFrame([data])
    if file_type not in data_processor.INGESTERS:
        raise HTTPException(400, "Unknown type")
    n = data_processor.INGESTERS[file_type](db, seller_id, df)
    return {"file_type": file_type, "rows_ingested": n}


@router.post("/analyze")
def analyze(payload: AnalyzeRequest, db: Session = Depends(get_db)):
    if payload.refresh:
        from ..services import web_search
        web_search.clear_cache()
    result = seller_workflow.run_workflow(payload.seller_id, payload.question)
    # store analysis
    a = models.Analysis(seller_id=payload.seller_id, question=payload.question, result=result["final"])
    db.add(a)
    db.commit()
    db.refresh(a)
    # create recommendations from analyst findings
    for f in result["analyst"].get("combined_findings", []):
        rec = models.Recommendation(seller_id=payload.seller_id, title=f, detail=f, priority="medium", category="insight", requires_approval=0)
        db.add(rec)
    db.commit()
    return {"analysis_id": a.id, **result["final"]}


@router.post("/chat/{agent}")
def chat_with_agent(agent: str, payload: AgentChatRequest, db: Session = Depends(get_db)):
    from ..services import agent_chat

    key = (agent or "").lower()
    if key not in agent_chat.AGENT_PROFILES:
        raise HTTPException(400, f"Unknown agent: {agent}")

    seller = db.query(models.Seller).filter(models.Seller.id == payload.seller_id).first()
    if not seller:
        raise HTTPException(404, "Seller not found")

    profile = {
        "name": seller.name,
        "business_type": seller.business_type or "general",
        "goals": seller.goals or "",
        "sales_channels": seller.sales_channels or "",
        "challenges": seller.challenges or "",
    }
    data = data_processor.load_seller_data(db, payload.seller_id)
    history = [h.dict() for h in (payload.history or [])]
    return agent_chat.answer(key, data, profile, payload.question, history, payload.refresh)


@router.get("/dashboard/{seller_id}")
def dashboard(seller_id: int, db: Session = Depends(get_db)):
    from ..services import analytics
    data = data_processor.load_seller_data(db, seller_id)
    summary = analytics.profit_summary(data["sales"], data["expenses"], data["products"])
    products = analytics.product_profitability(data["sales"], data["products"])
    inv = analytics.inventory_status(data["inventory"], data["sales"])
    sent = analytics.review_sentiment(data["reviews"])
    recs = db.query(models.Recommendation).filter(models.Recommendation.seller_id == seller_id).order_by(models.Recommendation.id.desc()).limit(20).all()
    rec_list = [{"id": r.id, "title": r.title, "detail": r.detail, "priority": r.priority, "category": r.category, "requires_approval": bool(r.requires_approval), "status": r.status} for r in recs]
    return {
        "summary": summary,
        "product_profitability": products,
        "inventory": inv,
        "sentiment": sent,
        "expense_breakdown": analytics.expense_breakdown(data["expenses"]),
        "recommendations": rec_list,
    }


@router.post("/approvals")
def approvals(payload: ApprovalRequest, db: Session = Depends(get_db)):
    rec = db.query(models.Recommendation).filter(models.Recommendation.id == payload.recommendation_id).first()
    if not rec:
        raise HTTPException(404, "Recommendation not found")
    rec.status = payload.status
    db.commit()
    return {"id": rec.id, "status": rec.status}


@router.get("/analyses/{seller_id}")
def list_analyses(seller_id: int, db: Session = Depends(get_db)):
    rows = db.query(models.Analysis).filter(models.Analysis.seller_id == seller_id).order_by(models.Analysis.id.desc()).limit(20).all()
    return [{"id": a.id, "question": a.question, "created_at": a.created_at.isoformat() if a.created_at else None, "result": a.result} for a in rows]


@router.get("/sellers/by-user/{user_id}")
def sellers_by_user(user_id: int, db: Session = Depends(get_db)):
    s = db.query(models.Seller).filter(models.Seller.user_id == user_id).first()
    if not s:
        return {"seller_id": None}
    return {"seller_id": s.id, "name": s.name, "business_type": s.business_type}


@router.get("/sellers/{seller_id}")
def get_seller(seller_id: int, db: Session = Depends(get_db)):
    s = db.query(models.Seller).filter(models.Seller.id == seller_id).first()
    if not s:
        raise HTTPException(404, "Not found")
    return {"id": s.id, "name": s.name, "business_type": s.business_type, "goals": s.goals}


@router.get("/ai/status")
def ai_status(agent: str = None):
    from ..services import llm
    return llm.status(agent)


@router.get("/ai/web-research")
def get_web_research():
    from ..services import web_search
    return {"enabled": web_search.is_enabled()}


@router.post("/ai/web-research")
def set_web_research(payload: WebResearchRequest):
    from ..services import web_search
    return {"enabled": web_search.set_enabled(payload.enabled)}
