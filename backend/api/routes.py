from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db, models
from ..database import db as dbmod
from .schemas import SellerOnboard, AnalyzeRequest, ApprovalRequest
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
async def upload(seller_id: int, file_type: str = Form(...), file: UploadFile = File(...), db: Session = Depends(get_db)):
    seller = db.query(models.Seller).filter(models.Seller.id == seller_id).first()
    if not seller:
        raise HTTPException(404, "Seller not found")
    content = await file.read()
    df = data_processor.read_csv_bytes(content, file.filename)
    ft = file_type.lower()
    if ft == "sales":
        n = data_processor.ingest_sales(db, seller_id, df)
    elif ft == "expenses":
        n = data_processor.ingest_expenses(db, seller_id, df)
    elif ft == "inventory":
        n = data_processor.ingest_inventory(db, seller_id, df)
    elif ft == "reviews":
        n = data_processor.ingest_reviews(db, seller_id, df)
    elif ft == "products":
        n = data_processor.ingest_products(db, seller_id, df)
    else:
        raise HTTPException(400, "Unknown file_type")
    return {"file_type": ft, "rows_ingested": n}


@router.post("/analyze")
def analyze(payload: AnalyzeRequest, db: Session = Depends(get_db)):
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
def ai_status():
    from ..services import llm
    return llm.status()
