import os
import re
from typing import Any, Dict, List

from app.classifiers.complaint_classifier import RULE_KEYWORDS, classifier_instance
from app.nlp.bilingual_corpus import CIVIC_GLOSSARY, PHRASE_TRANSLATIONS
from app.nlp.knowledge_base import retrieve_kb_answer

MODEL_VERSION = os.getenv("AI_MODEL_NAME", "tfidf-bilingual-civic-v1")

CIVIC_PROBLEM_HINTS = [
    "broken", "damaged", "pothole", "leak", "leaking", "overflow", "dirty", "garbage", "trash",
    "dark", "outage", "sparking", "hanging", "blocked", "clogged", "encroach", "illegal",
    "not working", "not coming", "no water", "power cut", "mosquito", "dengue", "toilet",
    "suggest category", "which department", "report ", "complaint about",
    "टूटी", "गड्ढ", "लीक", "गंदा", "कूड़ा", "कचरा", "बंद", "अंधेरा", "बिजली", "पानी", "नाली", "सीवर",
    "अतिक्रमण", "खराब", "समस्या", "नहीं आ रहा", "सफाई नहीं", "श्रेणी सुझा",
]


def resolve_language(message: str, language: str) -> str:
    if language in ("en", "hi"):
        return language
    return "hi" if re.search(r"[\u0900-\u097F]", message) else "en"


def looks_like_civic_issue(text: str) -> bool:
    lower = text.lower()
    if any(h in lower for h in CIVIC_PROBLEM_HINTS):
        return True
    for words in RULE_KEYWORDS.values():
        if any(w in lower for w in words):
            return True
    return False


def translate_assist(text: str, target_language: str) -> Dict:
    direction = "en_to_hi" if target_language == "hi" else "hi_to_en"
    mapping = PHRASE_TRANSLATIONS[direction]

    output = text
    matched_terms: List[Dict[str, str]] = []
    for src, dst in sorted(mapping.items(), key=lambda x: len(x[0]), reverse=True):
        if re.search(re.escape(src), output, flags=re.IGNORECASE):
            output = re.sub(re.escape(src), dst, output, flags=re.IGNORECASE)
            matched_terms.append({"source": src, "target": dst})

    if not matched_terms:
        for entry in CIVIC_GLOSSARY[:5]:
            matched_terms.append({"source": entry["en"], "target": entry["hi"]})

    note = (
        "सहायक अनुवाद स्थानीय नागरिक शब्दावली पर आधारित है।"
        if target_language == "hi"
        else "Translation assistance uses the local bilingual civic glossary without external cloud transfer."
    )

    return {
        "translated_text": output,
        "matched_glossary_terms": matched_terms,
        "note": note,
    }


def generate_analytics_insights(stats: Dict[str, Any], language: str = "en") -> Dict:
    total = int(stats.get("totalComplaints", 0))
    overdue = int(stats.get("overdueComplaints", 0))
    escalated = int(stats.get("escalatedComplaints", 0))
    resolved = int(stats.get("resolvedComplaints", 0))
    unrouted = int(stats.get("unroutedComplaints", 0))

    resolution_rate = round((resolved / total) * 100, 1) if total > 0 else 0.0

    insights: List[str] = []
    alerts: List[str] = []
    recommendations: List[str] = []

    if language == "hi":
        insights.append(f"कुल {total} शिकायतों में से {resolved} ({resolution_rate}%) का निस्तारण हो चुका है।")
        if overdue > 0:
            alerts.append(f"{overdue} शिकायतें निर्धारित SLA समय सीमा पार कर चुकी हैं।")
            recommendations.append("अति-लंबित शिकायतों की विभागवार समीक्षा कर प्राथमिकता तय करें।")
        if unrouted > 0:
            alerts.append(f"{unrouted} शिकायतें विभाग आवंटन समीक्षा कतार में हैं।")
            recommendations.append("अस्पष्ट क्षेत्र वाली शिकायतों को जिला एडमिन समीक्षा से शीघ्र आवंटित करें।")
        if escalated > 0:
            alerts.append(f"{escalated} शिकायतें उच्च स्तर पर अग्रसारित की गई हैं।")
        if not alerts:
            insights.append("वर्तमान में कोई गंभीर SLA या कतार चेतावनी सक्रिय नहीं है।")
    else:
        insights.append(f"{resolved} out of {total} complaints ({resolution_rate}%) have reached resolved/closed stages.")
        if overdue > 0:
            alerts.append(f"{overdue} complaint(s) have exceeded platform SLA target windows.")
            recommendations.append("Prioritize overdue department queues and review escalation bottlenecks.")
        if unrouted > 0:
            alerts.append(f"{unrouted} complaint(s) await supervisor routing review.")
            recommendations.append("Review unrouted queue items and refine district urban/rural routing rules.")
        if escalated > 0:
            alerts.append(f"{escalated} complaint(s) are currently escalated.")
        if not alerts:
            insights.append("No active SLA breach spikes or unrouted backlog alerts detected.")

    return {
        "insights": insights,
        "alerts": alerts,
        "recommendations": recommendations,
        "model_version": MODEL_VERSION,
    }


def chat_assistant(
    message: str,
    role: str = "CITIZEN",
    language: str = "auto",
    context: Dict[str, Any] | None = None,
) -> Dict:
    lang = resolve_language(message, language)
    lower = message.lower().strip()
    ctx = context or {}
    structured_draft = None
    suggested_actions: List[str] = []
    quick_replies: List[str] = []
    knowledge_source = None

    # 1. Friendly greeting handler
    if re.fullmatch(r"(hi|hello|hey|namaste|hii|helo|good morning|good evening|help|नमस्ते|नमस्कार|हैलो|मदद|सहायता)[!.? ]*", lower):
        if role == "AUTHORITY":
            reply = (
                "नमस्ते! मैं अधिकारी सहायता के लिए तैयार हूँ। आप किसी लंबी शिकायत का सारांश, आधिकारिक उत्तर ड्राफ्ट, या विभाग की लंबित व अति-लंबित कतार के बारे में पूछ सकते हैं।"
                if lang == "hi"
                else "Hello Officer! I can summarize long complaints, draft polite EN/HI citizen replies, and review your pending or overdue queue. Which complaint or queue summary do you need?"
            )
            quick_replies = (
                ["लंबित शिकायतों का सारांश", "आधिकारिक उत्तर ड्राफ्ट", "स्थिति नियम"]
                if lang == "hi"
                else ["Summarize pending queue", "Draft official response", "Draft awaiting info reply"]
            )
        elif role in ("SUPER_ADMIN", "DISTRICT_ADMIN"):
            reply = (
                "नमस्ते एडमिन! आप 10 जिलों के शिकायत रुझान, लंबित SLA जोखिम या अनआवंटित कतार के बारे में पूछ सकते हैं।"
                if lang == "hi"
                else "Hello Admin! Ask about district-wise complaint trends, overdue SLA alerts, or unrouted queues."
            )
            quick_replies = (
                ["जिलावार रुझान दिखाएं", "SLA चेतावनी सारांश"]
                if lang == "hi"
                else ["District-wise trends", "SLA & backlog alerts", "Explain unrouted queue"]
            )
        else:
            reply = (
                "नमस्ते! मैं नगर सहायक AI हूँ। मैं शिकायत दर्ज करने, सही विभाग व श्रेणी चुनने, शिकायत स्थिति समझने और ट्रैकिंग में मदद करता हूँ।\n\nआज मैं आपकी क्या सहायता कर सकता हूँ?"
                if lang == "hi"
                else "Hello! I am NAGAR SAHAYAK AI. I can help you register complaints, pick the right category & department, understand statuses, and track complaints.\n\nWhat would you like help with today?"
            )
            quick_replies = (
                ["नगर सेतु कैसे काम करता है?", "शिकायत कैसे दर्ज करें?", "मेरी शिकायत की स्थिति बताएं", "सड़क पर गड्ढे हैं"]
                if lang == "hi"
                else ["How does NAGAR SETU work?", "How to register a complaint?", "Check my complaint status", "Road pothole in my area"]
            )
        return {
            "reply": reply,
            "suggested_actions": [],
            "quick_replies": quick_replies,
            "structured_draft": None,
            "knowledge_source": "greeting",
            "model_version": MODEL_VERSION,
        }

    # 2. Citizen workflows
    if role == "CITIZEN":
        # 2a. Authenticated personal complaint status lookup (strictly from verified backend context)
        if any(w in lower for w in ["my complaint", "my status", "recent complaint", "मेरी शिकायत", "मेरी स्थिति", "मेरे मामले"]):
            user_cmps = ctx.get("userComplaints")
            if isinstance(user_cmps, list):
                if len(user_cmps) == 0:
                    reply = (
                        "आपके खाते में अभी कोई दर्ज शिकायत नहीं मिली। क्या आप नई शिकायत दर्ज करने में सहायता चाहते हैं?"
                        if lang == "hi"
                        else "No complaints were found in your account yet. Would you like step-by-step guidance to file your first complaint?"
                    )
                else:
                    lines = []
                    for c in user_cmps[:4]:
                        c_no = c.get("complaintNumber", "—")
                        st = c.get("status", "SUBMITTED")
                        dept = c.get("departmentName") or "Review Queue"
                        ttl = c.get("title", "")[:55]
                        lines.append(f"• {c_no} [{st}] — {ttl} ({dept})")
                    header = "आपकी हालिया दर्ज शिकायतें:" if lang == "hi" else "Here are your recent registered complaints:"
                    footer = (
                        "पूर्ण टाइमलाइन देखने के लिए 'मेरी शिकायतें' खोलें।"
                        if lang == "hi"
                        else "Open 'My Complaints' to view full timeline remarks or upload evidence."
                    )
                    reply = f"{header}\n" + "\n".join(lines) + f"\n\n{footer}"
                return {
                    "reply": reply,
                    "suggested_actions": ["Open My Complaints"],
                    "quick_replies": (
                        ["शिकायत की स्थितियां समझें", "शिकायत कैसे दर्ज करें?"]
                        if lang == "hi"
                        else ["Explain complaint statuses", "How to register a complaint?"]
                    ),
                    "structured_draft": None,
                    "knowledge_source": "authenticated_user_complaints",
                    "model_version": MODEL_VERSION,
                }
            else:
                reply = (
                    "व्यक्तिगत शिकायत विवरण गोपनीय रखे जाते हैं। कृपया लॉगिन करके 'मेरी शिकायतें' देखें या /track पर अपनी आईडी और एक्सेस टोकन डालें।"
                    if lang == "hi"
                    else "Private complaint statuses require authentication. Please sign in to view 'My Complaints' or open /track with your Complaint ID and email access token."
                )
                return {
                    "reply": reply,
                    "suggested_actions": ["Go to Track Page", "Sign In"],
                    "quick_replies": ["How do I track securely?", "Explain complaint statuses"],
                    "structured_draft": None,
                    "knowledge_source": "tracking_privacy_guard",
                    "model_version": MODEL_VERSION,
                }

        # 2b. Controlled Knowledge Base retrieval
        kb_hit = retrieve_kb_answer(message)
        if kb_hit and not looks_like_civic_issue(message):
            entry, _score = kb_hit
            knowledge_source = str(entry["id"])
            ans = str(entry["answer_hi"] if lang == "hi" else entry["answer_en"])
            follow = str(entry["followup_hi"] if lang == "hi" else entry["followup_en"])
            q_chips = list(entry["quick_replies_hi"] if lang == "hi" else entry["quick_replies_en"])
            return {
                "reply": f"{ans}\n\n{follow}",
                "suggested_actions": [],
                "quick_replies": q_chips,
                "structured_draft": None,
                "knowledge_source": knowledge_source,
                "model_version": MODEL_VERSION,
            }

        # 2c. Civic grievance description -> classify & suggest category/department
        if looks_like_civic_issue(message):
            area_hint = ctx.get("areaType")
            if not area_hint:
                if any(w in lower for w in ["village", "gram", "panchayat", "rural", "गाँव", "ग्राम"]):
                    area_hint = "RURAL"
                elif any(w in lower for w in ["ward", "colony", "city", "nagar", "शहर", "वार्ड", "मोहल्ला"]):
                    area_hint = "URBAN"

            pred = classifier_instance.classify(message, area_type=area_hint, language=lang)
            district_name = ctx.get("districtName") or ("आपके जिले" if lang == "hi" else "your selected district")
            structured_draft = {
                "suggestedCategoryCode": pred["predicted_category"],
                "suggestedDepartmentCode": pred["recommended_department_code"],
                "suggestedPriority": pred["recommended_priority"],
                "confidence": pred["confidence"],
                "missingHints": pred["missing_information_hints"],
            }
            if lang == "hi":
                reply = (
                    f"सुझाव ({district_name}):\n"
                    f"1. श्रेणी: {pred['predicted_category']}\n"
                    f"2. अनुशंसित विभाग: {pred['recommended_department_code']}\n"
                    f"3. प्राथमिकता: {pred['recommended_priority']}\n\n"
                    "नोट: यह एक AI सुझाव है; अंतिम विभागीय आवंटन अधिकृत प्रक्रिया से होगा।\n"
                    + (pred["missing_information_hints"][0] if pred["missing_information_hints"] else "क्या आप इसे 'शिकायत दर्ज करें' फ़ॉर्म में भरना चाहते हैं?")
                )
                quick_replies = ["शिकायत कैसे दर्ज करें?", "शिकायत की स्थितियां समझें"]
            else:
                reply = (
                    f"Advisory suggestion for {district_name}:\n"
                    f"1. Category: {pred['predicted_category']}\n"
                    f"2. Recommended Department: {pred['recommended_department_code']}\n"
                    f"3. Suggested Priority: {pred['recommended_priority']}\n\n"
                    "Note: AI routing suggestions are advisory; authorised officials verify final handling.\n"
                    + (pred["missing_information_hints"][0] if pred["missing_information_hints"] else "Would you like to apply this suggestion directly to the complaint form?")
                )
                quick_replies = ["How to register a complaint?", "Explain complaint statuses"]
            return {
                "reply": reply,
                "suggested_actions": ["Apply Suggestion to Complaint Form"],
                "quick_replies": quick_replies,
                "structured_draft": structured_draft,
                "knowledge_source": "civic_classifier",
                "model_version": MODEL_VERSION,
            }

        # 2d. Second-chance KB match if mildly phrased platform question
        if kb_hit:
            entry, _score = kb_hit
            ans = str(entry["answer_hi"] if lang == "hi" else entry["answer_en"])
            q_chips = list(entry["quick_replies_hi"] if lang == "hi" else entry["quick_replies_en"])
            return {
                "reply": ans,
                "suggested_actions": [],
                "quick_replies": q_chips,
                "structured_draft": None,
                "knowledge_source": str(entry["id"]),
                "model_version": MODEL_VERSION,
            }

        # 2e. Verified Unknown Fallback (Never hallucinate facts or force irrelevant complaint category!)
        reply = (
            "इस प्रश्न की सत्यापित जानकारी उपलब्ध नहीं है। NAGAR SETU केवल यूपी के 10 जिलों में नागरिक शिकायत दर्ज करने, ट्रैकिंग और विभागीय मार्गदर्शन में सहायता करता है।\n\nकृपया सहायता के लिए संपर्क पृष्ठ (/contact) देखें या अपनी नागरिक समस्या एक वाक्य में लिखें।"
            if lang == "hi"
            else "That specific information is unavailable here. NAGAR SETU assists with civic complaint filing, tracking, and department guidance across 10 UP districts.\n\nPlease visit the Contact & Support page (/contact) or describe a civic problem you want to report."
        )
        return {
            "reply": reply,
            "suggested_actions": ["Open Contact & Support"],
            "quick_replies": (
                ["नगर सेतु कैसे काम करता है?", "शिकायत कैसे दर्ज करें?", "सहायता व संपर्क"]
                if lang == "hi"
                else ["How does NAGAR SETU work?", "How to register a complaint?", "Contact & Support"]
            ),
            "structured_draft": None,
            "knowledge_source": "unknown_safe_fallback",
            "model_version": MODEL_VERSION,
        }

    # 3. Authority Dashboard AI
    elif role == "AUTHORITY":
        if any(w in lower for w in ["draft", "reply", "response", "awaiting", "जवाब", "उत्तर", "ड्राफ्ट"]):
            if "awaiting" in lower or "info" in lower or "जानकारी" in lower:
                reply = (
                    "सुझाया गया उत्तर (अतिरिक्त जानकारी हेतु):\n'कृपया स्थल का स्पष्ट लैंडमार्क या फ़ोटो साझा करें ताकि हमारी क्षेत्रीय टीम शीघ्र निरीक्षण कर सके।'"
                    if lang == "hi"
                    else "Suggested draft (Awaiting Information):\n'Please share an exact street landmark or photo of the issue so our field team can inspect and resolve it promptly.'"
                )
            else:
                reply = (
                    "सुझाया गया आधिकारिक उत्तर:\n'आपकी शिकायत दर्ज कर ली गई है और स्थल निरीक्षण हेतु क्षेत्रीय अधिकारी को सौंपी गई है। कार्य पूर्ण होने पर प्रमाण सहित अपडेट दिया जाएगा।'"
                    if lang == "hi"
                    else "Suggested official response:\n'Your complaint has been reviewed and assigned to our field team for inspection. Progress notes and completion proof will be updated on your timeline.'"
                )
            return {
                "reply": reply,
                "suggested_actions": ["Copy Draft Response", "Request Additional Info"],
                "quick_replies": ["Summarize pending queue", "Draft awaiting info reply"],
                "structured_draft": None,
                "knowledge_source": "authority_reply_template",
                "model_version": MODEL_VERSION,
            }

        elif any(w in lower for w in ["summary", "pending", "overdue", "queue", "सारांश", "लंबित"]):
            pending = int(ctx.get("pendingCount", 0))
            overdue = int(ctx.get("overdueCount", 0))
            dept_name = ctx.get("departmentName") or ("आपका विभाग" if lang == "hi" else "Your department")
            recent_list = ctx.get("recentComplaints") or []
            recent_text = ""
            if isinstance(recent_list, list) and recent_list:
                recent_text = "\n" + "\n".join(
                    f"• {c.get('complaintNumber')} [{c.get('status')}] — {str(c.get('title', ''))[:50]}"
                    for c in recent_list[:3]
                )
            reply = (
                f"{dept_name} कतार सारांश:\n• सक्रिय/लंबित: {pending}\n• SLA अवधि पार: {overdue}{recent_text}\n\nपहले अति-लंबित मामलों पर कार्रवाई करें।"
                if lang == "hi"
                else f"{dept_name} Queue Summary:\n• Active/Pending: {pending}\n• SLA Overdue: {overdue}{recent_text}\n\nPrioritize overdue cases first and attach inspection remarks."
            )
            return {
                "reply": reply,
                "suggested_actions": ["Filter Overdue Cases"],
                "quick_replies": ["Draft official response", "Summarize a complaint"],
                "structured_draft": None,
                "knowledge_source": "authority_queue_context",
                "model_version": MODEL_VERSION,
            }

        elif len(message.strip()) > 35 and looks_like_civic_issue(message):
            pred = classifier_instance.classify(message, language=lang)
            reply = (
                f"शिकायत मूल्यांकन सुझाव:\n• श्रेणी: {pred['predicted_category']}\n• अनुशंसित प्राथमिकता: {pred['recommended_priority']}\n• संभावित विभाग: {pred['recommended_department_code']}\n\nनोट: अंतिम प्रशासनिक निर्णय अधिकृत अधिकारी के पास ही रहेगा।"
                if lang == "hi"
                else f"Triage suggestion:\n• Category: {pred['predicted_category']}\n• Suggested priority: {pred['recommended_priority']}\n• Suggested department target: {pred['recommended_department_code']}\n\nNote: Advisory only — authorised officers control all transfers and resolutions."
            )
            return {
                "reply": reply,
                "suggested_actions": ["Transfer Department", "Update Complaint Status"],
                "quick_replies": ["Summarize pending queue", "Draft official response"],
                "structured_draft": None,
                "knowledge_source": "authority_triage",
                "model_version": MODEL_VERSION,
            }
        else:
            reply = (
                "अधिकारी सहायक तैयार है। आप कतार सारांश, उत्तर ड्राफ्ट, या किसी लंबी शिकायत के पाठ का संक्षिप्त विवरण पूछ सकते हैं।"
                if lang == "hi"
                else "Authority assistant ready. Ask me to summarize your pending/overdue queue, draft a citizen reply, or analyze a long complaint description."
            )
            return {
                "reply": reply,
                "suggested_actions": ["Summarize pending queue"],
                "quick_replies": ["Summarize pending queue", "Draft official response"],
                "structured_draft": None,
                "knowledge_source": "authority_help",
                "model_version": MODEL_VERSION,
            }

    # 4. Admin / District Admin Trends & Analytics AI
    else:
        insights = generate_analytics_insights(ctx, language=lang)
        breakdown = ctx.get("districtBreakdown")
        parts: List[str] = []
        parts.extend(insights["insights"])
        if insights["alerts"]:
            parts.extend(insights["alerts"])
        if insights["recommendations"]:
            parts.extend(insights["recommendations"])

        if isinstance(breakdown, list) and breakdown:
            top_districts = sorted(breakdown, key=lambda d: int(d.get("total", 0)), reverse=True)[:5]
            lines = [
                f"• {d.get('nameEn')} ({d.get('code')}): {d.get('total', 0)} total, {d.get('overdue', 0)} overdue, {d.get('resolved', 0)} resolved"
                for d in top_districts
            ]
            parts.append(("जिलावार शीर्ष सारांश:\n" if lang == "hi" else "Top Districts Breakdown:\n") + "\n".join(lines))

        reply = "\n\n".join(parts) if parts else (
            "एडमिन सहायक तैयार है। जिला प्रदर्शन, लंबित SLA जोखिम या अनआवंटित कतार के बारे में पूछें।"
            if lang == "hi"
            else "Admin AI assistant is ready. Ask about district-wise complaint trends, overdue SLA risks, or unrouted queues."
        )
        return {
            "reply": reply,
            "suggested_actions": ["Review Unrouted Queue", "Inspect AI Health"],
            "quick_replies": (
                ["जिलावार रुझान दिखाएं", "SLA चेतावनी सारांश"]
                if lang == "hi"
                else ["District-wise trends", "SLA & backlog alerts"]
            ),
            "structured_draft": None,
            "knowledge_source": "admin_analytics_context",
            "model_version": MODEL_VERSION,
        }
