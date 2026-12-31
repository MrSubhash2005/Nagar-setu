import logging
import os
import time
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from app.api.routes import router as ai_router
from app.classifiers.complaint_classifier import MODEL_VERSION, classifier_instance

load_dotenv()

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger("nagar-setu-ai")

START_TIME = time.time()

app = FastAPI(
    title="NAGAR SAHAYAK AI Service",
    description="Bilingual (Hindi/English) Civic Grievance Classification, Duplicate Detection, Summarisation, and Assistant API for NAGAR SETU.",
    version="1.0.0",
)

allowed_origins = [
    o.strip()
    for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:4000,http://localhost:5173").split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ai_router)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "nagar-sahayak-ai",
        "model_version": MODEL_VERSION,
        "classifier_loaded": classifier_instance.pipeline is not None,
        "uptime_seconds": round(time.time() - START_TIME, 2),
        "evaluation": classifier_instance.eval_report,
    }
