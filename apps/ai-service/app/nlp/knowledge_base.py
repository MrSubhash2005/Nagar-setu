"""
Verified controlled Knowledge Base for NAGAR SAHAYAK AI.
Only factual NAGAR SETU platform documentation, categories, status workflows,
and verified safety notices belong here. Never fabricate official contacts or claims.
"""

import re
from typing import Dict, List, Optional, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

KB_ENTRIES: List[Dict[str, object]] = [
    {
        "id": "how_it_works",
        "patterns": [
            "how does nagar setu work",
            "what is nagar setu",
            "platform overview",
            "how to use nagar setu",
            "नगर सेतु क्या है",
            "नगर सेतु कैसे काम करता है",
            "यह प्लेटफॉर्म कैसे काम करता है",
        ],
        "keywords": ["how", "work", "nagar setu", "platform", "overview", "क्या है", "कैसे काम"],
        "answer_en": (
            "NAGAR SETU connects residents across 10 Uttar Pradesh districts with the right public-service departments:\n"
            "1. Register & select your UP district.\n"
            "2. Submit a complaint with Urban/Rural area, Ward or Gram Panchayat, category & description.\n"
            "3. Receive a permanent database ID (e.g. NS-GKP-2026-000001) and track status updates.\n"
            "4. Rate resolution once complete or request reopening if unresolved.\n\n"
            "Note: NAGAR SETU is an independent civic platform, not an official government portal."
        ),
        "answer_hi": (
            "नगर सेतु उत्तर प्रदेश के 10 जिलों के नागरिकों को सही विभाग से जोड़ने का स्वतंत्र मंच है:\n"
            "1. अपना खाता बनाएं और जिला चुनें।\n"
            "2. शहरी/ग्रामीण क्षेत्र, वार्ड या ग्राम पंचायत, श्रेणी और विवरण के साथ शिकायत दर्ज करें।\n"
            "3. आपको स्थायी शिकायत आईडी (जैसे NS-GKP-2026-000001) मिलती है जिससे आप प्रगति देख सकते हैं।\n"
            "4. समाधान के बाद फीडबैक दें या अधूरा कार्य होने पर पुनः खोलने का अनुरोध करें।"
        ),
        "followup_en": "Would you like step-by-step help filing a new complaint?",
        "followup_hi": "क्या आप नई शिकायत दर्ज करने में सहायता चाहते हैं?",
        "quick_replies_en": ["How to register a complaint?", "Explain complaint statuses", "How do I track securely?"],
        "quick_replies_hi": ["शिकायत कैसे दर्ज करें?", "शिकायत की स्थितियां समझें", "शिकायत ट्रैक कैसे करें?"],
    },
    {
        "id": "register_complaint",
        "patterns": [
            "how to file a complaint",
            "how to register complaint",
            "raise complaint steps",
            "where submit complaint gps optional upload photo",
            "शिकायत कैसे दर्ज करें",
            "शिकायत कैसे लिखें",
            "नई शिकायत दर्ज करना",
        ],
        "keywords": ["register", "raise", "submit complaint", "file complaint", "form", "gps", "photo", "शिकायत दर्ज", "शिकायत कैसे"],
        "answer_en": (
            "Follow these steps in Citizen Dashboard → 'Raise Complaint':\n"
            "1. Select District, Urban or Rural area, and Ward / Block / Gram Panchayat.\n"
            "2. Pick a Category (or let AI suggest one from your description).\n"
            "3. Enter a short Title, clear Description, and Manual Address (GPS map pin is optional).\n"
            "4. Optionally attach a photo (JPG/PNG/WebP) or PDF and submit."
        ),
        "answer_hi": (
            "नागरिक डैशबोर्ड में 'शिकायत दर्ज करें' खोलकर ये आसान चरण अपनाएं:\n"
            "1. अपना जिला, शहरी या ग्रामीण क्षेत्र, और वार्ड / ब्लॉक / ग्राम पंचायत चुनें।\n"
            "2. उपयुक्त श्रेणी चुनें या AI से सुझाव लें।\n"
            "3. शीर्षक, स्पष्ट विवरण और पता भरें (GPS मैप पिन वैकल्पिक है)।\n"
            "4. चाहें तो फ़ोटो या PDF जोड़कर सबमिट करें।"
        ),
        "followup_en": "If you tell me your problem briefly (for example, 'broken streetlight' or 'dirty water'), I can suggest the right category.",
        "followup_hi": "यदि आप अपनी समस्या एक वाक्य में लिखें (जैसे 'सड़क पर गड्ढा' या 'गंदा पानी'), तो मैं सही श्रेणी सुझा सकता हूँ।",
        "quick_replies_en": ["Suggest category for road pothole", "Explain complaint statuses", "Supported 10 districts"],
        "quick_replies_hi": ["सड़क पर गड्ढे की श्रेणी बताएं", "शिकायत स्थितियां समझें", "10 जिले कौन से हैं?"],
    },
    {
        "id": "statuses",
        "patterns": [
            "explain complaint statuses",
            "what does awaiting information in progress resolved closed escalated mean",
            "status lifecycle stages",
            "शिकायत की स्थिति का मतलब",
            "स्टेटस क्या होता है",
        ],
        "keywords": ["status", "statuses", "lifecycle", "submitted", "received", "assigned", "in_progress", "awaiting", "resolved", "closed", "escalated", "reopened", "स्थिति", "स्टेटस"],
        "answer_en": (
            "NAGAR SETU complaint statuses follow a clear lifecycle:\n"
            "• Submitted → Saved in database with unique ID.\n"
            "• Received / Assigned → Accepted by your district department or officer.\n"
            "• In Progress → Field work or inspection is underway.\n"
            "• Awaiting Information → Officer requested clarification or detail from you.\n"
            "• Resolved → Department completed work & may attach evidence.\n"
            "• Closed / Reopened → Closed after your feedback, or reopened if incomplete.\n"
            "• Escalated → Flagged for higher review after SLA target delay."
        ),
        "answer_hi": (
            "शिकायत की प्रमुख स्थितियां:\n"
            "• दर्ज (Submitted): डेटाबेस में स्थायी आईडी के साथ दर्ज।\n"
            "• प्राप्त / आवंटित (Received/Assigned): संबंधित विभाग व अधिकारी को सौंपी गई।\n"
            "• प्रगति पर (In Progress): अधिकारी द्वारा जांच या कार्य जारी है।\n"
            "• जानकारी अपेक्षित (Awaiting Information): आपसे अतिरिक्त विवरण मांगा गया है।\n"
            "• निस्तारित (Resolved): कार्य पूर्ण कर प्रमाण जोड़ा गया है।\n"
            "• बंद / पुनः खुली (Closed/Reopened): आपकी संतुष्टि के बाद बंद, या अधूरे काम पर पुनः खुली।"
        ),
        "followup_en": "Want to check the status of your own submitted complaints?",
        "followup_hi": "क्या आप अपनी दर्ज शिकायत की वर्तमान स्थिति देखना चाहते हैं?",
        "quick_replies_en": ["Check my complaint status", "How do I track securely?", "How to register a complaint?"],
        "quick_replies_hi": ["मेरी शिकायत की स्थिति बताएं", "शिकायत ट्रैक कैसे करें?", "शिकायत कैसे दर्ज करें?"],
    },
    {
        "id": "tracking",
        "patterns": [
            "how to track complaint",
            "track status securely access token",
            "where is my tracking link",
            "शिकायत ट्रैक कैसे करें",
            "ट्रैकिंग टोकन",
        ],
        "keywords": ["track", "tracking", "token", "tracking link", "access token", "ट्रैक", "ट्रैकिंग"],
        "answer_en": (
            "To protect citizen privacy, complaint details cannot be viewed by Complaint ID alone.\n"
            "You can track progress in two secure ways:\n"
            "1. Open 'Track Complaint' (/track) with BOTH your Complaint ID and the Access Token from your confirmation email or dashboard.\n"
            "2. Sign in to Citizen Dashboard → 'My Complaints' to view timeline history, officer remarks, and resolution photos directly."
        ),
        "answer_hi": (
            "नागरिक निजता की सुरक्षा के लिए केवल शिकायत आईडी से विवरण नहीं दिखाया जाता।\n"
            "आप दो सुरक्षित तरीकों से स्थिति देख सकते हैं:\n"
            "1. 'शिकायत ट्रैक करें' (/track) पर अपनी शिकायत आईडी और ईमेल/डैशबोर्ड से मिला एक्सेस टोकन डालें।\n"
            "2. लॉगिन करके 'मेरी शिकायतें' में पूरा टाइमलाइन इतिहास और समाधान फोटो देखें।"
        ),
        "followup_en": "Are you logged in right now and would like me to check your recent complaints?",
        "followup_hi": "क्या मैं आपके खाते की हालिया शिकायतों की स्थिति जांचूं?",
        "quick_replies_en": ["Check my complaint status", "Explain complaint statuses", "Contact & Support"],
        "quick_replies_hi": ["मेरी शिकायत की स्थिति बताएं", "शिकायत स्थितियां समझें", "सहायता व संपर्क"],
    },
    {
        "id": "categories_routing",
        "patterns": [
            "what categories and departments are supported",
            "which department handles my complaint",
            "urban rural routing rules districts",
            "10 districts supported",
            "कौन कौन से विभाग और श्रेणियां हैं",
            "कौन से 10 जिले शामिल हैं",
        ],
        "keywords": ["category", "categories", "department", "departments", "routing", "districts", "gorakhpur", "lucknow", "varanasi", "विभाग", "श्रेणी", "जिले"],
        "answer_en": (
            "Supported across 10 UP districts (Gorakhpur, Lucknow, Varanasi, Prayagraj, Meerut, Kanpur Nagar, Ayodhya, Agra, Moradabad, Bareilly):\n"
            "• Roads & Potholes → Urban: Nagar Nigam | Rural: PWD\n"
            "• Streetlights & Garbage → Urban: Nagar Nigam / Sanitation | Rural: Gram Panchayat\n"
            "• Water Supply → Water Supply / Jal Kal\n"
            "• Electricity → Electricity Dept (DISCOM)\n"
            "• Drainage, Health Clinics, Govt Schools, Encroachment, Public Toilets & Govt Services.\n"
            "If routing is unclear, District Admin places it in a review queue—never discarded."
        ),
        "answer_hi": (
            "उत्तर प्रदेश के 10 जिलों (गोरखपुर, लखनऊ, वाराणसी, प्रयागराज, मेरठ, कानपुर नगर, अयोध्या, आगरा, मुरादाबाद, बरेली) में प्रमुख विभाग:\n"
            "• सड़क व गड्ढे → शहर: नगर निगम | गाँव: लोक निर्माण विभाग (PWD)\n"
            "• स्ट्रीट लाइट व सफाई → शहर: नगर निगम/सफाई | गाँव: ग्राम पंचायत\n"
            "• पेयजल → जल आपूर्ति / जल कल | बिजली → विद्युत विभाग\n"
            "• स्वास्थ्य, शिक्षा, नाली, अतिक्रमण व राजस्व।"
        ),
        "followup_en": "Describe your civic issue and mention whether the area is urban or rural for a tailored department suggestion.",
        "followup_hi": "अपनी समस्या और शहरी/ग्रामीण क्षेत्र बताएं, मैं सही विभाग सुझाऊंगा।",
        "quick_replies_en": ["Broken streetlight on road", "Water pipe leakage", "How to register a complaint?"],
        "quick_replies_hi": ["सड़क की लाइट खराब है", "पानी की पाइप लीक है", "शिकायत कैसे दर्ज करें?"],
    },
    {
        "id": "account_authority",
        "patterns": [
            "account registration login email verification password",
            "how authority login onboarding activation request access works",
            "know your city mps mlas officials",
            "खाता पंजीकरण और लॉगिन कैसे करें",
            "अधिकारी लॉगिन और सत्यापन",
            "अपना शहर जानें",
        ],
        "keywords": ["account", "login", "signup", "verification", "authority", "activation", "invite", "know your city", "officials", "mp", "mla", "लॉगिन", "अधिकारी", "पंजीकरण"],
        "answer_en": (
            "• Citizens: Register at /register with email + mobile + CAPTCHA, verify your email link, and sign in at /login.\n"
            "• Authorities: Cannot self-register publicly. Submit verification details at /authority/request-access → Admin reviews & approves → Use your single-use activation email link at /authority/activate to set a password → Log in at /authority/login.\n"
            "• Know Your City (/know-your-city): View 10-district heritage photos, public office contacts, administrative officials, and elected MPs/MLAs with official source links."
        ),
        "answer_hi": (
            "• नागरिक: /register पर ईमेल, मोबाइल और कैप्चा के साथ खाता बनाएं, ईमेल सत्यापित करें और /login से प्रवेश करें।\n"
            "• विभागीय अधिकारी: सीधे पंजीकरण संभव नहीं है। /authority/request-access पर सत्यापन अनुरोध भेजें → एडमिन स्वीकृति के बाद सक्रियण लिंक से पासवर्ड सेट करें → /authority/login से लॉगिन करें।\n"
            "• अपना शहर जानें: सभी 10 जिलों के पर्यटन स्थल, कार्यालय और जनप्रतिनिधि विवरण देखें।"
        ),
        "followup_en": "Are you signing in as a citizen or requesting official department access?",
        "followup_hi": "क्या आप नागरिक के रूप में सहायता चाहते हैं या अधिकारी सत्यापन के बारे में?",
        "quick_replies_en": ["How to register a complaint?", "How do I track securely?", "Emergency helpline"],
        "quick_replies_hi": ["शिकायत कैसे दर्ज करें?", "शिकायत ट्रैक कैसे करें?", "आपातकालीन हेल्पलाइन"],
    },
    {
        "id": "emergency_and_support",
        "patterns": [
            "emergency ambulance police fire helpline contact support",
            "who built nagar setu official government website jansunwai",
            "आपातकालीन सहायता नंबर संपर्क",
            "क्या यह सरकारी वेबसाइट है",
        ],
        "keywords": ["emergency", "112", "police", "fire", "ambulance", "support", "contact", "helpline", "government", "jansunwai", "pgportal", "आपातकालीन", "सहायता", "संपर्क"],
        "answer_en": (
            "• For immediate life, fire, crime, or medical emergencies in UP, dial official Emergency Helpline 112 right away—do not wait for an online civic ticket.\n"
            "• Official government portals listed for reference on /contact include up.gov.in, jansunwai.up.nic.in, and pgportal.gov.in.\n"
            "• NAGAR SETU is an independent civic platform built by Subhash Mourya. Visit /contact for platform technical support details."
        ),
        "answer_hi": (
            "• किसी भी तुरंत खतरे, पुलिस, आग या चिकित्सा आपातकाल में आधिकारिक हेल्पलाइन 112 पर कॉल करें—ऑनलाइन शिकायत की प्रतीक्षा न करें।\n"
            "• आधिकारिक सरकारी संदर्भ लिंक (/contact पर): up.gov.in, jansunwai.up.nic.in व pgportal.gov.in।\n"
            "• नगर सेतु एक स्वतंत्र मंच है। तकनीकी सहायता के लिए 'संपर्क' (/contact) पृष्ठ देखें।"
        ),
        "followup_en": "You can open the Contact & Help page for all district collectorate links.",
        "followup_hi": "सभी जिला वेबसाइट लिंक के लिए संपर्क पृष्ठ देखें।",
        "quick_replies_en": ["How does NAGAR SETU work?", "How to register a complaint?"],
        "quick_replies_hi": ["नगर सेतु कैसे काम करता है?", "शिकायत कैसे दर्ज करें?"],
    },
]

# Pre-fit light TF-IDF matcher over KB patterns for clean semantic retrieval
_KB_TEXTS = [" ".join(item["patterns"]) + " " + " ".join(item["keywords"]) for item in KB_ENTRIES]
_KB_VECTORIZER = TfidfVectorizer(ngram_range=(1, 2), lowercase=True)
_KB_MATRIX = _KB_VECTORIZER.fit_transform(_KB_TEXTS)


def retrieve_kb_answer(query: str) -> Optional[Tuple[Dict[str, object], float]]:
    q = query.strip().lower()
    if not q:
        return None
    q_vec = _KB_VECTORIZER.transform([q])
    sims = cosine_similarity(q_vec, _KB_MATRIX)[0]

    best_idx = -1
    best_score = 0.0
    for idx, entry in enumerate(KB_ENTRIES):
        kw_hits = sum(1 for kw in entry["keywords"] if kw in q)
        combined = float(sims[idx]) + min(0.45, kw_hits * 0.16)
        if combined > best_score:
            best_score = combined
            best_idx = idx

    if best_idx >= 0 and best_score >= 0.20:
        return KB_ENTRIES[best_idx], round(best_score, 3)
    return None
