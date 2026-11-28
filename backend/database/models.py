from sqlalchemy import Column, Integer, String, Float, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from .db import Base


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    password_hash = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    sellers = relationship("Seller", back_populates="owner", cascade="all, delete-orphan")


class Seller(Base):
    __tablename__ = "sellers"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    name = Column(String, nullable=False)
    business_type = Column(String, default="general")
    sales_channels = Column(String, default="")
    goals = Column(Text, default="")
    challenges = Column(Text, default="")
    report_frequency = Column(String, default="weekly")
    automation_level = Column(String, default="recommendations")
    created_at = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="sellers")

    products = relationship("Product", back_populates="seller", cascade="all, delete-orphan")
    sales = relationship("Sale", back_populates="seller", cascade="all, delete-orphan")
    expenses = relationship("Expense", back_populates="seller", cascade="all, delete-orphan")
    inventory = relationship("InventoryItem", back_populates="seller", cascade="all, delete-orphan")
    reviews = relationship("Review", back_populates="seller", cascade="all, delete-orphan")
    analyses = relationship("Analysis", back_populates="seller", cascade="all, delete-orphan")
    recommendations = relationship("Recommendation", back_populates="seller", cascade="all, delete-orphan")


class Product(Base):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True, index=True)
    seller_id = Column(Integer, ForeignKey("sellers.id"), nullable=False)
    product_id = Column(String, index=True)
    name = Column(String, nullable=False)
    category = Column(String, default="")
    cost = Column(Float, default=0.0)
    price = Column(Float, default=0.0)
    seller = relationship("Seller", back_populates="products")



class Sale(Base):
    __tablename__ = "sales"
    id = Column(Integer, primary_key=True, index=True)
    seller_id = Column(Integer, ForeignKey("sellers.id"), nullable=False)
    order_id = Column(String, default="")
    product_id = Column(String, default="")
    product_name = Column(String, default="")
    quantity = Column(Integer, default=0)
    revenue = Column(Float, default=0.0)
    date = Column(String, default="")
    seller = relationship("Seller", back_populates="sales")


class Expense(Base):
    __tablename__ = "expenses"
    id = Column(Integer, primary_key=True, index=True)
    seller_id = Column(Integer, ForeignKey("sellers.id"), nullable=False)
    category = Column(String, default="")
    amount = Column(Float, default=0.0)
    date = Column(String, default="")
    description = Column(String, default="")
    seller = relationship("Seller", back_populates="expenses")


class InventoryItem(Base):
    __tablename__ = "inventory"
    id = Column(Integer, primary_key=True, index=True)
    seller_id = Column(Integer, ForeignKey("sellers.id"), nullable=False)
    product_id = Column(String, default="")
    product_name = Column(String, default="")
    stock = Column(Integer, default=0)
    reorder_level = Column(Integer, default=0)
    seller = relationship("Seller", back_populates="inventory")


class Review(Base):
    __tablename__ = "reviews"
    id = Column(Integer, primary_key=True, index=True)
    seller_id = Column(Integer, ForeignKey("sellers.id"), nullable=False)
    product_id = Column(String, default="")
    product_name = Column(String, default="")
    rating = Column(Float, default=0.0)
    text = Column(Text, default="")
    date = Column(String, default="")
    seller = relationship("Seller", back_populates="reviews")


class Analysis(Base):
    __tablename__ = "analyses"
    id = Column(Integer, primary_key=True, index=True)
    seller_id = Column(Integer, ForeignKey("sellers.id"), nullable=False)
    question = Column(Text, default="")
    result = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)
    seller = relationship("Seller", back_populates="analyses")


class Recommendation(Base):
    __tablename__ = "recommendations"
    id = Column(Integer, primary_key=True, index=True)
    seller_id = Column(Integer, ForeignKey("sellers.id"), nullable=False)
    title = Column(String, default="")
    detail = Column(Text, default="")
    priority = Column(String, default="medium")
    category = Column(String, default="")
    requires_approval = Column(Integer, default=0)
    status = Column(String, default="pending")  # pending/approved/rejected
    created_at = Column(DateTime, default=datetime.utcnow)
    seller = relationship("Seller", back_populates="recommendations")
