from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class ClassifyRequest(BaseModel):
    text: str = Field(..., min_length=3, max_length=5000)
    title: Optional[str] = Field(default=None, max_length=300)
    area_type: Optional[Literal["URBAN", "RURAL"]] = None
    language: Literal["en", "hi"] = "en"


class ClassifyResponse(BaseModel):
    predicted_category: str
    recommended_department_code: str
    recommended_priority: Literal["LOW", "MEDIUM", "HIGH", "URGENT"]
    confidence: float
    detected_language: Literal["en", "hi", "mixed"]
    missing_information_hints: List[str]
    keywords_matched: List[str]
    model_version: str
    used_fallback: bool = False


class DuplicateCandidateInput(BaseModel):
    id: str
    complaint_number: str
    title: str
    description: str
    category_code: Optional[str] = None
    locality: Optional[str] = None


class DuplicateCheckRequest(BaseModel):
    title: str = Field(..., min_length=3)
    description: str = Field(..., min_length=5)
    locality: Optional[str] = None
    candidates: List[DuplicateCandidateInput] = Field(default_factory=list)
    threshold: float = Field(default=0.38, ge=0.1, le=0.95)


class DuplicateMatch(BaseModel):
    id: str
    complaint_number: str
    title: str
    similarity: float
    reason: str


class DuplicateCheckResponse(BaseModel):
    matches: List[DuplicateMatch]
    model_version: str


class SummarizeRequest(BaseModel):
    title: Optional[str] = None
    description: str = Field(..., min_length=5, max_length=8000)
    language: Literal["en", "hi"] = "en"


class SummarizeResponse(BaseModel):
    summary: str
    key_points: List[str]
    urgency_signals: List[str]
    model_version: str


class TranslateAssistRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=3000)
    target_language: Literal["en", "hi"]


class TranslateAssistResponse(BaseModel):
    translated_text: str
    matched_glossary_terms: List[Dict[str, str]]
    note: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    role: Literal["CITIZEN", "AUTHORITY", "DISTRICT_ADMIN", "SUPER_ADMIN"] = "CITIZEN"
    language: Literal["en", "hi", "auto"] = "auto"
    context: Optional[Dict[str, Any]] = None


class ChatResponse(BaseModel):
    reply: str
    suggested_actions: List[str] = Field(default_factory=list)
    quick_replies: List[str] = Field(default_factory=list)
    structured_draft: Optional[Dict[str, Any]] = None
    knowledge_source: Optional[str] = None
    model_version: str


class AnalyticsInsightsRequest(BaseModel):
    stats: Dict[str, Any]
    language: Literal["en", "hi"] = "en"


class AnalyticsInsightsResponse(BaseModel):
    insights: List[str]
    alerts: List[str]
    recommendations: List[str]
    model_version: str
