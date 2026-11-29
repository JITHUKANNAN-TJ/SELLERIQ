from pydantic import BaseModel
from typing import Optional, List


class SellerOnboard(BaseModel):
    name: str
    business_type: str = "general"
    sales_channels: str = ""
    goals: str = ""
    challenges: str = ""
    report_frequency: str = "weekly"
    automation_level: str = "recommendations"
    user_id: Optional[int] = None


class AnalyzeRequest(BaseModel):
    seller_id: int
    question: str
    refresh: bool = False


class ChatMessage(BaseModel):
    role: str = "user"
    content: str


class AgentChatRequest(BaseModel):
    seller_id: int
    question: str
    history: List[ChatMessage] = []
    refresh: bool = False


class WebResearchRequest(BaseModel):
    enabled: bool


class ApprovalRequest(BaseModel):
    recommendation_id: int
    status: str  # approved/rejected
