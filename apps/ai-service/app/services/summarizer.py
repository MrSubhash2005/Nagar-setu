import os
import re
from typing import Dict, List

from app.nlp.bilingual_corpus import HIGH_KEYWORDS, URGENT_KEYWORDS

MODEL_VERSION = os.getenv("AI_MODEL_NAME", "tfidf-bilingual-civic-v1")


def summarize_complaint(title: str | None, description: str, language: str = "en") -> Dict:
    sentences = [s.strip() for s in re.split(r"[।.!?]+", description) if s.strip()]
    if not sentences:
        sentences = [description.strip()]

    summary = sentences[0]
    if len(sentences) > 1 and len(summary) < 120:
        summary = f"{summary}. {sentences[1]}"
    if title and title.lower() not in summary.lower():
        summary = f"{title}: {summary}"

    if len(summary) > 260:
        summary = summary[:257].rstrip() + "..."

    key_points = sentences[:4]
    lower = f"{title or ''} {description}".lower()
    urgency_signals = [kw for kw in (URGENT_KEYWORDS + HIGH_KEYWORDS) if kw in lower][:6]

    if not urgency_signals and language == "hi":
        urgency_signals = ["कोई आपातकालीन संकेत नहीं — सामान्य प्राथमिकता"]
    elif not urgency_signals:
        urgency_signals = ["No immediate emergency keywords detected — standard SLA review"]

    return {
        "summary": summary,
        "key_points": key_points,
        "urgency_signals": urgency_signals,
        "model_version": MODEL_VERSION,
    }
