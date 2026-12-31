import os
from typing import Dict, List

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

MODEL_VERSION = os.getenv("AI_MODEL_NAME", "tfidf-bilingual-civic-v1")


def find_duplicate_candidates(
    title: str,
    description: str,
    locality: str | None,
    candidates: List[Dict],
    threshold: float = 0.38,
) -> List[Dict]:
    if not candidates:
        return []

    query_text = f"{title} {description} {locality or ''}".strip()
    corpus = [query_text] + [
        f"{c.get('title', '')} {c.get('description', '')} {c.get('locality') or ''}".strip()
        for c in candidates
    ]

    vectorizer = TfidfVectorizer(ngram_range=(1, 2), lowercase=True, min_df=1)
    matrix = vectorizer.fit_transform(corpus)
    sims = cosine_similarity(matrix[0:1], matrix[1:]).flatten()

    matches: List[Dict] = []
    for idx, sim in enumerate(sims):
        score = float(sim)
        cand = candidates[idx]
        same_locality = bool(
            locality
            and cand.get("locality")
            and locality.strip().lower() in cand["locality"].strip().lower()
        )
        effective_score = min(0.99, score + (0.08 if same_locality else 0.0))
        if effective_score >= threshold:
            reason = "High textual similarity" + (" in same locality" if same_locality else "")
            matches.append(
                {
                    "id": cand["id"],
                    "complaint_number": cand["complaint_number"],
                    "title": cand["title"],
                    "similarity": round(effective_score, 3),
                    "reason": reason,
                }
            )

    matches.sort(key=lambda m: m["similarity"], reverse=True)
    return matches[:5]
