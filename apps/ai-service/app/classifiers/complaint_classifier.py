import json
import os
import re
from pathlib import Path
from typing import Dict, List, Tuple

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import FeatureUnion, Pipeline

from app.nlp.bilingual_corpus import (
    CATEGORY_DEPARTMENT_MAP,
    CIVIC_LABELED_DATASET,
    HIGH_KEYWORDS,
    URGENT_KEYWORDS,
)

MODEL_VERSION = os.getenv("AI_MODEL_NAME", "tfidf-bilingual-civic-v1")
MODEL_DIR = Path(__file__).resolve().parent.parent / "models"
MODEL_PATH = MODEL_DIR / "civic_classifier.joblib"
EVAL_PATH = MODEL_DIR / "eval_report.json"

RULE_KEYWORDS: Dict[str, List[str]] = {
    "ROAD_DAMAGE": ["pothole", "road", "highway", "asphalt", "culvert", "गड्ढा", "गड्ढे", "सड़क", "उखड़"],
    "STREETLIGHTS": ["streetlight", "street light", "lamp", "dark", "highmast", "स्ट्रीट लाइट", "लाइट", "अंधेरा"],
    "WATER_SUPPLY": ["water", "tap", "pipeline", "handpump", "jal kal", "पानी", "पेयजल", "हैंडपंप", "नल"],
    "DRAINAGE": ["drain", "drainage", "sewer", "waterlogging", "nali", "नाली", "सीवर", "जलभराव", "नाला"],
    "GARBAGE_SANITATION": ["garbage", "trash", "waste", "dustbin", "sweep", "safai", "कूड़ा", "कचरा", "सफाई", "गंदगी"],
    "ELECTRICITY": ["electricity", "power cut", "transformer", "voltage", "wire", "बिजली", "ट्रांसफार्मर", "तार"],
    "PUBLIC_TOILETS": ["toilet", "shauchalaya", "washroom", "urinal", "शौचालय"],
    "GOV_OFFICE_SERVICES": ["certificate", "tehsil", "pension", "counter", "file", "प्रमाण पत्र", "तहसील", "कार्यालय"],
    "PUBLIC_HEALTH": ["hospital", "health", "doctor", "medicine", "fogging", "dengue", "अस्पताल", "स्वास्थ्य", "डॉक्टर", "दवा"],
    "EDUCATION_FACILITIES": ["school", "classroom", "teacher", "mid day", "विद्यालय", "स्कूल", "छात्र"],
    "PUBLIC_INFRASTRUCTURE": ["footpath", "railing", "shelter", "community hall", "bridge", "फुटपाथ", "रेलिंग", "यात्री शेड"],
    "ENCROACHMENT": ["encroachment", "illegal", "occupied", "kabza", "अतिक्रमण", "अवैध कब्जा", "कब्जा"],
    "RURAL_DEVELOPMENT": ["block", "bdo", "mgnrega", "kharanja", "ब्लॉक", "ग्रामीण विकास", "खड़ंजा"],
    "PANCHAYAT_ISSUES": ["panchayat", "gram sabha", "vdo", "pradhan", "पंचायत", "ग्राम सभा"],
    "MUNICIPAL_SERVICES": ["park", "stray", "municipal", "tree", "पार्क", "नगर निगम", "आवारा"],
}


def detect_language(text: str) -> str:
    has_devanagari = bool(re.search(r"[\u0900-\u097F]", text))
    has_latin = bool(re.search(r"[A-Za-z]", text))
    if has_devanagari and has_latin:
        return "mixed"
    if has_devanagari:
        return "hi"
    return "en"


def _build_pipeline() -> Pipeline:
    features = FeatureUnion(
        [
            ("word", TfidfVectorizer(ngram_range=(1, 2), lowercase=True, min_df=1)),
            ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), lowercase=True, min_df=1)),
        ]
    )
    return Pipeline(
        [
            ("features", features),
            ("clf", LogisticRegression(max_iter=1000, C=4.0, random_state=42)),
        ]
    )


def train_and_evaluate(force: bool = False) -> Dict:
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    if MODEL_PATH.exists() and EVAL_PATH.exists() and not force:
        with open(EVAL_PATH, "r", encoding="utf-8") as f:
            return json.load(f)

    texts = [t for t, _ in CIVIC_LABELED_DATASET]
    labels = [c for _, c in CIVIC_LABELED_DATASET]

    # Genuine stratified train/test split evaluation (no inflated claims)
    X_train, X_test, y_train, y_test = train_test_split(
        texts, labels, test_size=0.25, random_state=42, stratify=labels
    )
    eval_pipe = _build_pipeline()
    eval_pipe.fit(X_train, y_train)
    preds = eval_pipe.predict(X_test)
    acc = round(float(accuracy_score(y_test, preds)), 4)
    macro_f1 = round(float(f1_score(y_test, preds, average="macro", zero_division=0)), 4)

    # Fit production artifact on full curated corpus
    prod_pipe = _build_pipeline()
    prod_pipe.fit(texts, labels)
    joblib.dump(prod_pipe, MODEL_PATH)

    report = {
        "model_version": MODEL_VERSION,
        "dataset_total_samples": len(texts),
        "num_categories": len(set(labels)),
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "held_out_accuracy": acc,
        "held_out_macro_f1": macro_f1,
        "note": "Measured strictly on held-out 25% stratified split of curated bilingual seed corpus.",
    }
    with open(EVAL_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    return report


class CivicClassifier:
    def __init__(self) -> None:
        self.pipeline: Pipeline | None = None
        self.eval_report: Dict = {}
        self.load_or_train()

    def load_or_train(self) -> None:
        try:
            self.eval_report = train_and_evaluate(force=False)
            self.pipeline = joblib.load(MODEL_PATH)
        except Exception:
            self.pipeline = None

    def classify(self, text: str, title: str | None = None, area_type: str | None = None, language: str = "en") -> Dict:
        combined = f"{title or ''} {text}".strip()
        lower = combined.lower()
        lang = detect_language(combined)

        matched_keywords: List[str] = []
        rule_scores: Dict[str, int] = {}
        for cat, kws in RULE_KEYWORDS.items():
            hits = [kw for kw in kws if kw in lower]
            if hits:
                rule_scores[cat] = len(hits)
                matched_keywords.extend(hits)

        used_fallback = False
        predicted_cat = "OTHER_CIVIC"
        confidence = 0.45

        if self.pipeline is not None:
            probs = self.pipeline.predict_proba([combined])[0]
            classes = self.pipeline.classes_
            best_idx = int(probs.argmax())
            ml_cat = str(classes[best_idx])
            ml_conf = float(probs[best_idx])

            if rule_scores:
                top_rule_cat = max(rule_scores, key=lambda k: rule_scores[k])
                # Blend ML prediction with explicit keyword boost when ML confidence is moderate
                if ml_cat == top_rule_cat:
                    predicted_cat = ml_cat
                    confidence = min(0.97, round(ml_conf + 0.18, 3))
                elif ml_conf < 0.35 and rule_scores[top_rule_cat] >= 2:
                    predicted_cat = top_rule_cat
                    confidence = 0.72
                else:
                    predicted_cat = ml_cat
                    confidence = round(ml_conf, 3)
            else:
                predicted_cat = ml_cat
                confidence = round(ml_conf, 3)
        else:
            used_fallback = True
            if rule_scores:
                predicted_cat = max(rule_scores, key=lambda k: rule_scores[k])
                confidence = min(0.85, 0.5 + 0.1 * rule_scores[predicted_cat])

        dept_mapping = CATEGORY_DEPARTMENT_MAP.get(predicted_cat, {"urban": "DISTRICT_ADMIN", "rural": "DISTRICT_ADMIN"})
        area_key = "rural" if area_type == "RURAL" else "urban"
        recommended_dept = dept_mapping[area_key]

        # Priority heuristic
        if any(k in lower for k in URGENT_KEYWORDS):
            priority = "URGENT"
        elif any(k in lower for k in HIGH_KEYWORDS):
            priority = "HIGH"
        elif len(combined) > 120:
            priority = "MEDIUM"
        else:
            priority = "LOW"

        # Missing information hints
        hints: List[str] = []
        if not any(w in lower for w in ["ward", "village", "gram", "mohalla", "road", "marg", "sector", "colony", "वार्ड", "गांव", "मोहल्ला", "मार्ग", "सड़क"]):
            hints.append("कृपया सटीक मोहल्ला, वार्ड या ग्राम का नाम जोड़ें।" if language == "hi" else "Consider adding the exact locality, ward, or village landmark.")
        if len(text.strip()) < 35:
            hints.append("समस्या कब से है और क्या प्रभाव पड़ रहा है, यह स्पष्ट लिखें।" if language == "hi" else "Include how long the issue has persisted and who is affected.")

        return {
            "predicted_category": predicted_cat,
            "recommended_department_code": recommended_dept,
            "recommended_priority": priority,
            "confidence": confidence,
            "detected_language": lang,
            "missing_information_hints": hints,
            "keywords_matched": sorted(set(matched_keywords))[:8],
            "model_version": MODEL_VERSION,
            "used_fallback": used_fallback,
        }


classifier_instance = CivicClassifier()
