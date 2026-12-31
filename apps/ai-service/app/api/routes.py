from fastapi import APIRouter

from app.classifiers.complaint_classifier import classifier_instance
from app.duplicate_detection.detector import MODEL_VERSION, find_duplicate_candidates
from app.models.schemas import (
    AnalyticsInsightsRequest,
    AnalyticsInsightsResponse,
    ChatRequest,
    ChatResponse,
    ClassifyRequest,
    ClassifyResponse,
    DuplicateCheckRequest,
    DuplicateCheckResponse,
    SummarizeRequest,
    SummarizeResponse,
    TranslateAssistRequest,
    TranslateAssistResponse,
)
from app.services.chatbot import chat_assistant, generate_analytics_insights, translate_assist
from app.services.summarizer import summarize_complaint

router = APIRouter(prefix="/api/v1", tags=["NAGAR SAHAYAK AI"])


@router.post("/classify", response_model=ClassifyResponse)
def classify_complaint(req: ClassifyRequest) -> ClassifyResponse:
    result = classifier_instance.classify(
        text=req.text,
        title=req.title,
        area_type=req.area_type,
        language=req.language,
    )
    return ClassifyResponse(**result)


@router.post("/duplicates", response_model=DuplicateCheckResponse)
def check_duplicates(req: DuplicateCheckRequest) -> DuplicateCheckResponse:
    matches = find_duplicate_candidates(
        title=req.title,
        description=req.description,
        locality=req.locality,
        candidates=[c.model_dump() for c in req.candidates],
        threshold=req.threshold,
    )
    return DuplicateCheckResponse(matches=matches, model_version=MODEL_VERSION)


@router.post("/summarize", response_model=SummarizeResponse)
def summarize(req: SummarizeRequest) -> SummarizeResponse:
    res = summarize_complaint(title=req.title, description=req.description, language=req.language)
    return SummarizeResponse(**res)


@router.post("/translate-assist", response_model=TranslateAssistResponse)
def translate(req: TranslateAssistRequest) -> TranslateAssistResponse:
    res = translate_assist(text=req.text, target_language=req.target_language)
    return TranslateAssistResponse(**res)


@router.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest) -> ChatResponse:
    res = chat_assistant(
        message=req.message,
        role=req.role,
        language=req.language,
        context=req.context,
    )
    return ChatResponse(**res)


@router.post("/analytics-insights", response_model=AnalyticsInsightsResponse)
def analytics(req: AnalyticsInsightsRequest) -> AnalyticsInsightsResponse:
    res = generate_analytics_insights(stats=req.stats, language=req.language)
    return AnalyticsInsightsResponse(**res)


@router.get("/metrics")
def model_metrics():
    return classifier_instance.eval_report
