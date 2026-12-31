import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["service"] == "nagar-sahayak-ai"
    assert data["classifier_loaded"] is True
    assert "held_out_accuracy" in data["evaluation"]


def test_classify_english_road_damage():
    resp = client.post(
        "/api/v1/classify",
        json={
            "title": "Deep pothole near bus stand",
            "text": "There is a huge pothole on the main road causing bike accidents daily.",
            "area_type": "URBAN",
            "language": "en",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["predicted_category"] == "ROAD_DAMAGE"
    assert data["recommended_department_code"] == "NAGAR_NIGAM"
    assert data["recommended_priority"] in ("HIGH", "URGENT")


def test_classify_hindi_water_supply():
    resp = client.post(
        "/api/v1/classify",
        json={
            "text": "हमारे वार्ड में तीन दिन से पीने का पानी नहीं आ रहा है और पाइपलाइन से गंदा पानी आ रहा है।",
            "area_type": "RURAL",
            "language": "hi",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["predicted_category"] == "WATER_SUPPLY"
    assert data["recommended_department_code"] == "WATER_SUPPLY"
    assert data["detected_language"] in ("hi", "mixed")


def test_duplicate_detection():
    resp = client.post(
        "/api/v1/duplicates",
        json={
            "title": "Broken streetlight in Ward 12",
            "description": "Streetlights near the main crossing have not been working for 5 days.",
            "locality": "Vikas Nagar Ward 12",
            "candidates": [
                {
                    "id": "cmp_1",
                    "complaint_number": "NS-LKO-2026-000001",
                    "title": "Streetlights not working in Ward 12",
                    "description": "Streetlights near main crossing have been off for 4 days.",
                    "locality": "Vikas Nagar Ward 12",
                },
                {
                    "id": "cmp_2",
                    "complaint_number": "NS-LKO-2026-000002",
                    "title": "Garbage pile near station",
                    "description": "Garbage not picked up near station.",
                    "locality": "Charbagh",
                },
            ],
        },
    )
    assert resp.status_code == 200
    matches = resp.json()["matches"]
    assert len(matches) >= 1
    assert matches[0]["id"] == "cmp_1"


def test_summarize_and_chat_and_invalid_input():
    sum_resp = client.post(
        "/api/v1/summarize",
        json={
            "title": "Transformer spark hazard",
            "description": "Electric transformer near primary school is sparking heavily. Live wire is hanging low since morning.",
            "language": "en",
        },
    )
    assert sum_resp.status_code == 200
    assert len(sum_resp.json()["urgency_signals"]) >= 1

    chat_resp = client.post(
        "/api/v1/chat",
        json={"message": "गली में कूड़ा नहीं उठ रहा है", "role": "CITIZEN", "language": "hi"},
    )
    assert chat_resp.status_code == 200
    assert chat_resp.json()["structured_draft"] is not None

    greet_resp = client.post(
        "/api/v1/chat",
        json={"message": "Hello", "role": "CITIZEN", "language": "auto"},
    )
    assert greet_resp.status_code == 200
    assert greet_resp.json()["structured_draft"] is None
    assert len(greet_resp.json()["quick_replies"]) >= 2

    unknown_resp = client.post(
        "/api/v1/chat",
        json={"message": "What is the stock price of gold tomorrow in Tokyo?", "role": "CITIZEN", "language": "en"},
    )
    assert unknown_resp.status_code == 200
    assert unknown_resp.json()["knowledge_source"] == "unknown_safe_fallback"
    assert unknown_resp.json()["structured_draft"] is None

    status_kb = client.post(
        "/api/v1/chat",
        json={"message": "Explain complaint statuses", "role": "CITIZEN", "language": "en"},
    )
    assert status_kb.status_code == 200
    assert status_kb.json()["knowledge_source"] == "statuses"

    kyc_chat = client.post(
        "/api/v1/chat",
        json={"message": "Where can I check MP and MLA details in Know Your City?", "role": "CITIZEN", "language": "en"},
    )
    assert kyc_chat.status_code == 200
    assert "Know Your City" in kyc_chat.json()["reply"]

    auth_chat = client.post(
        "/api/v1/chat",
        json={"message": "How do officers submit authority request access verification?", "role": "CITIZEN", "language": "en"},
    )
    assert auth_chat.status_code == 200
    assert "/authority/request-access" in auth_chat.json()["reply"]

    admin_chat = client.post(
        "/api/v1/chat",
        json={
            "message": "Show district-wise complaint trends",
            "role": "SUPER_ADMIN",
            "language": "en",
            "context": {
                "totalComplaints": 12,
                "resolvedComplaints": 6,
                "overdueComplaints": 2,
                "districtBreakdown": [{"code": "LKO", "nameEn": "Lucknow", "total": 5, "overdue": 1, "resolved": 3}],
            },
        },
    )
    assert admin_chat.status_code == 200
    assert "Lucknow" in admin_chat.json()["reply"]

    bad_resp = client.post("/api/v1/classify", json={"text": "ab"})
    assert bad_resp.status_code == 422
