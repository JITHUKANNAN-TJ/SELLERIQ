import io
import pandas as pd
from sqlalchemy.orm import Session
from ..database import models


def read_csv_bytes(content: bytes, filename: str) -> pd.DataFrame:
    if filename.lower().endswith((".xlsx", ".xls")):
        return pd.read_excel(io.BytesIO(content))
    return pd.read_csv(io.BytesIO(content))


def ingest_sales(db: Session, seller_id: int, df: pd.DataFrame) -> int:
    count = 0
    for _, r in df.iterrows():
        db.add(models.Sale(
            seller_id=seller_id,
            order_id=str(r.get("order_id", r.get("OrderID", ""))),
            product_id=str(r.get("product_id", r.get("ProductID", ""))),
            product_name=str(r.get("product_name", r.get("ProductName", ""))),
            quantity=int(r.get("quantity", r.get("Quantity", 0)) or 0),
            revenue=float(r.get("revenue", r.get("Revenue", r.get("amount", 0))) or 0),
            date=str(r.get("date", r.get("Date", ""))),
        ))
        count += 1
    db.commit()
    return count


def ingest_expenses(db: Session, seller_id: int, df: pd.DataFrame) -> int:
    count = 0
    for _, r in df.iterrows():
        db.add(models.Expense(
            seller_id=seller_id,
            category=str(r.get("category", r.get("Category", ""))),
            amount=float(r.get("amount", r.get("Amount", 0)) or 0),
            date=str(r.get("date", r.get("Date", ""))),
            description=str(r.get("description", r.get("Description", ""))),
        ))
        count += 1
    db.commit()
    return count


def ingest_inventory(db: Session, seller_id: int, df: pd.DataFrame) -> int:
    count = 0
    for _, r in df.iterrows():
        db.add(models.InventoryItem(
            seller_id=seller_id,
            product_id=str(r.get("product_id", r.get("ProductID", ""))),
            product_name=str(r.get("product_name", r.get("ProductName", ""))),
            stock=int(r.get("stock", r.get("Stock", 0)) or 0),
            reorder_level=int(r.get("reorder_level", r.get("ReorderLevel", 0)) or 0),
        ))
        count += 1
    db.commit()
    return count


def ingest_reviews(db: Session, seller_id: int, df: pd.DataFrame) -> int:
    count = 0
    for _, r in df.iterrows():
        db.add(models.Review(
            seller_id=seller_id,
            product_id=str(r.get("product_id", r.get("ProductID", ""))),
            product_name=str(r.get("product_name", r.get("ProductName", ""))),
            rating=float(r.get("rating", r.get("Rating", 0)) or 0),
            text=str(r.get("text", r.get("review", r.get("Review", "")))),
            date=str(r.get("date", r.get("Date", ""))),
        ))
        count += 1
    db.commit()
    return count


def ingest_products(db: Session, seller_id: int, df: pd.DataFrame) -> int:
    count = 0
    for _, r in df.iterrows():
        db.add(models.Product(
            seller_id=seller_id,
            product_id=str(r.get("product_id", r.get("ProductID", ""))),
            name=str(r.get("name", r.get("product_name", r.get("ProductName", "")))),
            category=str(r.get("category", r.get("Category", ""))),
            cost=float(r.get("cost", r.get("Cost", 0)) or 0),
            price=float(r.get("price", r.get("Price", 0)) or 0),
        ))
        count += 1
    db.commit()
    return count


def load_seller_data(db: Session, seller_id: int):
    sales = db.query(models.Sale).filter(models.Sale.seller_id == seller_id).all()
    expenses = db.query(models.Expense).filter(models.Expense.seller_id == seller_id).all()
    inventory = db.query(models.InventoryItem).filter(models.InventoryItem.seller_id == seller_id).all()
    reviews = db.query(models.Review).filter(models.Review.seller_id == seller_id).all()
    products = db.query(models.Product).filter(models.Product.seller_id == seller_id).all()

    sales_df = pd.DataFrame([{
        "order_id": s.order_id, "product_id": s.product_id, "product_name": s.product_name,
        "quantity": s.quantity, "revenue": s.revenue, "date": s.date,
    } for s in sales])
    expenses_df = pd.DataFrame([{"category": e.category, "amount": e.amount, "date": e.date, "description": e.description} for e in expenses])
    inventory_df = pd.DataFrame([{"product_id": i.product_id, "product_name": i.product_name, "stock": i.stock, "reorder_level": i.reorder_level} for i in inventory])
    reviews_df = pd.DataFrame([{"product_id": r.product_id, "product_name": r.product_name, "rating": r.rating, "text": r.text, "date": r.date} for r in reviews])
    products_df = pd.DataFrame([{"product_id": p.product_id, "name": p.name, "category": p.category, "cost": p.cost, "price": p.price} for p in products])

    if sales_df.empty:
        sales_df = pd.DataFrame(columns=["order_id", "product_id", "product_name", "quantity", "revenue", "date"])
    if expenses_df.empty:
        expenses_df = pd.DataFrame(columns=["category", "amount", "date", "description"])
    if inventory_df.empty:
        inventory_df = pd.DataFrame(columns=["product_id", "product_name", "stock", "reorder_level"])
    if reviews_df.empty:
        reviews_df = pd.DataFrame(columns=["product_id", "product_name", "rating", "text", "date"])
    if products_df.empty:
        products_df = pd.DataFrame(columns=["product_id", "name", "category", "cost", "price"])

    return {
        "sales": sales_df,
        "expenses": expenses_df,
        "inventory": inventory_df,
        "reviews": reviews_df,
        "products": products_df,
    }
