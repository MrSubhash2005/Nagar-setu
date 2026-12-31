import { env } from '../config/env';
import { prisma } from '../config/prisma';

const TIMEOUT_MS = 5000;

async function postToAi<T>(path: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const resp = await fetch(`${env.AI_SERVICE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!resp.ok) {
      return { ok: false };
    }
    const data = (await resp.json()) as T;
    return { ok: true, data };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

export async function getAiHealth() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const resp = await fetch(`${env.AI_SERVICE_URL}/health`, { signal: controller.signal });
    if (!resp.ok) return { online: false, mode: 'fallback' };
    const data = await resp.json();
    return { online: true, mode: 'python-fastapi', details: data };
  } catch {
    return { online: false, mode: 'typescript-rule-fallback' };
  } finally {
    clearTimeout(timer);
  }
}

function localClassifyFallback(text: string, areaType?: 'URBAN' | 'RURAL', language = 'en') {
  const lower = text.toLowerCase();
  const rules: Array<{ cat: string; urban: string; rural: string; words: string[] }> = [
    { cat: 'ROAD_DAMAGE', urban: 'NAGAR_NIGAM', rural: 'PWD', words: ['pothole', 'road', 'गड्ढ', 'सड़क'] },
    { cat: 'STREETLIGHTS', urban: 'NAGAR_NIGAM', rural: 'GRAM_PANCHAYAT', words: ['streetlight', 'light', 'लाइट', 'अंधेरा'] },
    { cat: 'WATER_SUPPLY', urban: 'WATER_SUPPLY', rural: 'WATER_SUPPLY', words: ['water', 'tap', 'handpump', 'पानी', 'पेयजल', 'हैंडपंप'] },
    { cat: 'DRAINAGE', urban: 'NAGAR_NIGAM', rural: 'RURAL_DEV', words: ['drain', 'sewer', 'waterlog', 'नाली', 'सीवर', 'जलभराव'] },
    { cat: 'GARBAGE_SANITATION', urban: 'SANITATION', rural: 'GRAM_PANCHAYAT', words: ['garbage', 'trash', 'waste', 'कूड़ा', 'कचरा', 'सफाई'] },
    { cat: 'ELECTRICITY', urban: 'ELECTRICITY', rural: 'ELECTRICITY', words: ['electricity', 'transformer', 'power', 'बिजली', 'ट्रांसफार्मर'] },
    { cat: 'PUBLIC_TOILETS', urban: 'SANITATION', rural: 'GRAM_PANCHAYAT', words: ['toilet', 'शौचालय'] },
    { cat: 'PUBLIC_HEALTH', urban: 'HEALTH', rural: 'HEALTH', words: ['hospital', 'doctor', 'dengue', 'अस्पताल', 'स्वास्थ्य'] },
    { cat: 'EDUCATION_FACILITIES', urban: 'EDUCATION', rural: 'EDUCATION', words: ['school', 'स्कूल', 'विद्यालय'] },
    { cat: 'ENCROACHMENT', urban: 'NAGAR_NIGAM', rural: 'REVENUE', words: ['encroach', 'illegal', 'अतिक्रमण', 'कब्जा'] },
  ];

  let predicted = 'OTHER_CIVIC';
  let dept = 'DISTRICT_ADMIN';
  const matched: string[] = [];

  for (const r of rules) {
    const hits = r.words.filter((w) => lower.includes(w));
    if (hits.length > 0) {
      predicted = r.cat;
      dept = areaType === 'RURAL' ? r.rural : r.urban;
      matched.push(...hits);
      break;
    }
  }

  const urgentWords = ['sparking', 'accident', 'emergency', 'करंट', 'दुर्घटना', 'खतरा'];
  const priority = urgentWords.some((w) => lower.includes(w)) ? 'URGENT' : 'MEDIUM';

  return {
    predicted_category: predicted,
    recommended_department_code: dept,
    recommended_priority: priority,
    confidence: matched.length > 0 ? 0.62 : 0.4,
    detected_language: /[\u0900-\u097F]/.test(text) ? 'hi' : 'en',
    missing_information_hints:
      text.length < 30
        ? [language === 'hi' ? 'कृपया स्थान और समस्या की अवधि जोड़ें।' : 'Please include location details and issue duration.']
        : [],
    keywords_matched: matched,
    model_version: 'ts-local-fallback-v1',
    used_fallback: true,
  };
}

export async function classifyComplaintText(params: {
  text: string;
  title?: string;
  areaType?: 'URBAN' | 'RURAL';
  language?: 'en' | 'hi';
  complaintId?: string;
}) {
  const aiResp = await postToAi<ReturnType<typeof localClassifyFallback>>('/api/v1/classify', {
    text: params.text,
    title: params.title,
    area_type: params.areaType,
    language: params.language ?? 'en',
  });

  const result = aiResp.ok
    ? aiResp.data
    : localClassifyFallback(`${params.title || ''} ${params.text}`, params.areaType, params.language);

  try {
    await prisma.aiRecommendation.create({
      data: {
        complaintId: params.complaintId ?? null,
        inputText: `${params.title || ''} ${params.text}`.slice(0, 1500),
        predictedCategory: result.predicted_category,
        recommendedDeptCode: result.recommended_department_code,
        recommendedPriority: result.recommended_priority,
        confidenceScore: result.confidence,
        modelVersion: result.model_version,
        wasFallback: Boolean(result.used_fallback),
      },
    });
  } catch {
    // Non-blocking audit persistence for AI recommendation
  }

  return result;
}

export async function checkComplaintDuplicates(params: {
  districtId: string;
  title: string;
  description: string;
  locality?: string;
}) {
  const openComplaints = await prisma.complaint.findMany({
    where: {
      districtId: params.districtId,
      status: { notIn: ['CLOSED', 'REJECTED'] },
      isArchived: false,
    },
    select: {
      id: true,
      complaintNumber: true,
      title: true,
      description: true,
      locality: true,
      category: { select: { code: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const candidates = openComplaints.map((c) => ({
    id: c.id,
    complaint_number: c.complaintNumber,
    title: c.title,
    description: c.description,
    locality: c.locality,
    category_code: c.category.code,
  }));

  const aiResp = await postToAi<{ matches: Array<{ id: string; complaint_number: string; title: string; similarity: number; reason: string }>; model_version: string }>(
    '/api/v1/duplicates',
    {
      title: params.title,
      description: params.description,
      locality: params.locality,
      candidates,
    }
  );

  if (aiResp.ok) return aiResp.data;

  // Local token overlap fallback if AI service offline
  const words = new Set(
    `${params.title} ${params.description}`
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 3)
  );
  const matches = openComplaints
    .map((c) => {
      const cWords = new Set(`${c.title} ${c.description}`.toLowerCase().split(/\s+/));
      let overlap = 0;
      for (const w of words) if (cWords.has(w)) overlap++;
      const unionSize = Math.max(1, words.size + cWords.size - overlap);
      const similarity = overlap / unionSize;
      return {
        id: c.id,
        complaint_number: c.complaintNumber,
        title: c.title,
        similarity: Number(similarity.toFixed(3)),
        reason: 'Local token overlap fallback',
      };
    })
    .filter((m) => m.similarity >= 0.25)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 5);

  return { matches, model_version: 'ts-local-fallback-v1' };
}

export async function summarizeText(params: { title?: string; description: string; language?: 'en' | 'hi' }) {
  const aiResp = await postToAi<{ summary: string; key_points: string[]; urgency_signals: string[]; model_version: string }>(
    '/api/v1/summarize',
    {
      title: params.title,
      description: params.description,
      language: params.language ?? 'en',
    }
  );
  if (aiResp.ok) return aiResp.data;

  return {
    summary: params.description.slice(0, 220),
    key_points: [params.description.slice(0, 180)],
    urgency_signals: ['Local fallback mode'],
    model_version: 'ts-local-fallback-v1',
  };
}

export async function translateAssist(params: { text: string; targetLanguage: 'en' | 'hi' }) {
  const aiResp = await postToAi<{ translated_text: string; matched_glossary_terms: Array<{ source: string; target: string }>; note: string }>(
    '/api/v1/translate-assist',
    {
      text: params.text,
      target_language: params.targetLanguage,
    }
  );
  if (aiResp.ok) return aiResp.data;

  return {
    translated_text: params.text,
    matched_glossary_terms: [],
    note: 'Python AI service offline; returning original text unchanged.',
  };
}

export async function chatWithAi(params: {
  message: string;
  role: 'CITIZEN' | 'AUTHORITY' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN';
  language: 'en' | 'hi' | 'auto';
  context?: Record<string, unknown>;
}) {
  const aiResp = await postToAi<{
    reply: string;
    suggested_actions: string[];
    quick_replies?: string[];
    structured_draft?: unknown;
    knowledge_source?: string;
    model_version: string;
  }>('/api/v1/chat', {
    message: params.message,
    role: params.role,
    language: params.language,
    context: params.context ?? {},
  });
  if (aiResp.ok) return aiResp.data;

  const lang = params.language === 'hi' || (params.language === 'auto' && /[\u0900-\u097F]/.test(params.message)) ? 'hi' : 'en';
  const lower = params.message.trim().toLowerCase();

  if (/^(hi|hello|hey|namaste|help|नमस्ते|नमस्कार|मदद)[!.? ]*$/i.test(lower)) {
    return {
      reply:
        lang === 'hi'
          ? 'नमस्ते! मैं नगर सहायक AI हूँ। आप शिकायत दर्ज करने, विभाग सुझाव पाने या स्थिति जानने में मदद मांग सकते हैं।'
          : 'Hello! I am NAGAR SAHAYAK AI. Ask how NAGAR SETU works, how to file a complaint, or describe a civic issue.',
      suggested_actions: ['Raise Complaint'],
      quick_replies:
        lang === 'hi'
          ? ['नगर सेतु कैसे काम करता है?', 'शिकायत कैसे दर्ज करें?']
          : ['How does NAGAR SETU work?', 'How to register a complaint?'],
      structured_draft: null,
      model_version: 'ts-local-fallback-v2',
    };
  }

  const pred = localClassifyFallback(params.message, undefined, lang);
  if (pred.keywords_matched.length === 0) {
    return {
      reply:
        lang === 'hi'
          ? 'इस प्रश्न की सत्यापित जानकारी अभी उपलब्ध नहीं है। कृपया संपर्क पृष्ठ (/contact) देखें या अपनी नागरिक समस्या संक्षेप में लिखें।'
          : 'Detailed guidance on that topic is unavailable offline. Visit /contact for support or describe a civic problem to classify.',
      suggested_actions: [],
      quick_replies: lang === 'hi' ? ['शिकायत कैसे दर्ज करें?'] : ['How does NAGAR SETU work?', 'How to register a complaint?'],
      structured_draft: null,
      model_version: 'ts-local-fallback-v2',
    };
  }

  return {
    reply:
      lang === 'hi'
        ? `स्थानीय सहायक सुझाव: श्रेणी '${pred.predicted_category}' और विभाग '${pred.recommended_department_code}' उपयुक्त प्रतीत होता है।`
        : `Advisory suggestion (offline mode): Category '${pred.predicted_category}' and department '${pred.recommended_department_code}'.`,
    suggested_actions: ['Apply Suggestion to Complaint Form'],
    quick_replies: [],
    structured_draft: pred,
    model_version: 'ts-local-fallback-v2',
  };
}
