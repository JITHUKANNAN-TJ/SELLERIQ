import io
import pandas as pd
from sqlalchemy.orm import Session
from ..database import models


REQUIRED_FIELDS = {
    "sales": ["product_name", "quantity", "revenue"],
    "expenses": ["category", "amount"],
    "inventory": ["product_name", "stock"],
    "reviews": ["text"],
    "products": ["name", "cost", "price"],
}

# Map of possible header variants -> canonical field
HEADER_ALIASES = {
    "order_id": ["order_id", "orderid", "order", "id"],
    "product_id": ["product_id", "productid", "sku", "item_id", "itemid"],
    "product_name": ["product_name", "productname", "name", "product", "item", "title"],
    "quantity": ["quantity", "qty", "units", "count"],
    "revenue": ["revenue", "amount", "total", "sales", "price_sold", "value"],
    "date": ["date", "order_date", "created_at", "day"],
    "category": ["category", "type", "expense_type", "group"],
    "amount": ["amount", "cost", "value", "expense"],
    "stock": ["stock", "quantity_on_hand", "on_hand", "available", "inventory"],
    "reorder_level": ["reorder_level", "reorder", "threshold", "min_stock", "reorder_point"],
    "rating": ["rating", "stars", "score"],
    "text": ["text", "review", "comment", "feedback", "body"],
    "cost": ["cost", "unit_cost", "purchase_cost"],
    "price": ["price", "selling_price", "sale_price", "mrp"],
    "name": ["name", "product_name", "title", "item"],
}


def normalize_header(h: str) -> str:
    return str(h).strip().lower().replace(" ", "_").replace("-", "_")


def detect_field(header: str) -> str:
    nh = normalize_header(header)
    for field, aliases in HEADER_ALIASES.items():
        if nh in aliases or nh == field:
            return field
    return nh


def detect_file_type(df: pd.DataFrame) -> str:
    headers = [normalize_header(c) for c in df.columns]
    fields = set(detect_field(h) for h in headers)
    scores = {
        "sales": len({"product_name", "quantity", "revenue"} & fields),
        "expenses": len({"category", "amount"} & fields),
        "inventory": len({"product_name", "stock"} & fields),
        "reviews": len({"text"} & fields) + (1 if "rating" in fields else 0),
        "products": len({"name", "cost", "price"} & fields),
    }
    best = max(scores, key=lambda k: scores[k])
    if scores[best] == 0:
        return "unknown"
    return best


def read_csv_bytes(content: bytes, filename: str) -> pd.DataFrame:
    if filename.lower().endswith((".xlsx", ".xls")):
        return pd.read_excel(io.BytesIO(content))
    # try csv with various separators
    for sep in [",", ";", "\t", "|"]:
        try:
            df = pd.read_csv(io.BytesIO(content), sep=sep)
            if len(df.columns) > 1:
                return df
        except Exception:
            continue
    return pd.read_csv(io.BytesIO(content))


def apply_mapping(df: pd.DataFrame, mapping: dict) -> pd.DataFrame:
    # mapping: {source_col: canonical_field}
    rename = {}
    for src, canonical in mapping.items():
        if src in df.columns and canonical:
            rename[src] = canonical
    out = df.rename(columns=rename).copy()
    return out


def auto_map_columns(df: pd.DataFrame) -> dict:
    mapping = {}
    for c in df.columns:
        mapping[c] = detect_field(c)
    return mapping


def validate_rows(df: pd.DataFrame, file_type: str) -> list:
    issues = []
    required = REQUIRED_FIELDS.get(file_type, [])
    for idx, row in df.iterrows():
        rownum = int(idx) + 2  # +2 for header + 1-based
        for field in required:
            val = row.get(field)
            if pd.isna(val) or str(val).strip() == "":
                issues.append({"row": rownum, "field": field, "message": f"Missing required field '{field}'"})
        # numeric checks
        for field in ["quantity", "revenue", "amount", "stock", "reorder_level", "rating", "cost", "price"]:
            if field in df.columns:
                val = row.get(field)
                if pd.notna(val):
                    try:
                        float(val)
                    except (ValueError, TypeError):
                        issues.append({"row": rownum, "field": field, "message": f"Non-numeric value in '{field}': {val}"})
    return issues


def preview_dataframe(df: pd.DataFrame, file_type: str, mapping: dict = None) -> dict:
    if mapping:
        df = apply_mapping(df, mapping)
    detected = detect_file_type(df) if file_type == "auto" else file_type
    if file_type == "auto":
        file_type = detected
    issues = validate_rows(df, file_type)
    # limit preview rows
    preview = df.head(10).fillna("").to_dict(orient="records")
    return {
        "detected_type": detected,
        "file_type": file_type,
        "columns": list(df.columns),
        "mapped_fields": list(df.columns),
        "row_count": len(df),
        "preview": preview,
        "issues": issues,
        "issue_count": len(issues),
    }


# --- ingestion (existing, unchanged) ---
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

INGESTERS = {
    "sales": ingest_sales,
    "expenses": ingest_expenses,
    "inventory": ingest_inventory,
    "reviews": ingest_reviews,
    "products": ingest_products,
}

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