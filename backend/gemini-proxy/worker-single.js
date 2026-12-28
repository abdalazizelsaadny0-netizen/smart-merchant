const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic']);
const MAX_IMAGE_BASE64_LENGTH = 6_000_000; // ~4.5 MB decoded image
const MAX_TEXT_LENGTH = 1500;

export function corsHeaders(origin = '*') {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-App-Secret',
  };
}

function jsonResponse(payload, status = 200, origin = '*') {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(origin),
    },
  });
}

function sanitizeParsedEntry(raw, fallbackTitle, lang) {
  const type = raw?.type === 'expense' ? 'expense' : 'sale';
  const quantity = Math.max(1, Math.min(100000, Number(raw?.quantity) || 1));
  const totalAmount = Math.max(0, Math.round((Number(raw?.totalAmount) || 0) * 100) / 100);
  const unitPriceRaw = Number(raw?.unitPrice);
  const unitPrice =
    Number.isFinite(unitPriceRaw) && unitPriceRaw >= 0
      ? Math.round(unitPriceRaw * 100) / 100
      : Math.round((totalAmount / quantity) * 100) / 100;

  let paidAmount =
    raw?.paidAmount === undefined || raw?.paidAmount === null
      ? totalAmount
      : Math.max(0, Math.min(totalAmount, Math.round((Number(raw.paidAmount) || 0) * 100) / 100));

  let status = 'paid';
  if (raw?.status === 'credit' || (totalAmount > 0 && paidAmount <= 0)) {
    status = 'credit';
    paidAmount = 0;
  } else if (raw?.status === 'partial' || (paidAmount > 0 && paidAmount < totalAmount)) {
    status = 'partial';
  }

  return {
    type,
    title: String(raw?.title || fallbackTitle || (lang === 'ar' ? 'عملية' : 'Transaction')).slice(0, 60),
    partyName: String(raw?.partyName || '').slice(0, 40),
    quantity,
    unitPrice,
    totalAmount,
    paidAmount,
    status,
    category: String(
      raw?.category ||
        (type === 'sale'
          ? lang === 'ar'
            ? 'مبيعات عامة'
            : 'General Sales'
          : lang === 'ar'
            ? 'مصروفات عامة'
            : 'General Expense')
    ).slice(0, 32),
    notes: String(raw?.notes || '').slice(0, 200),
  };
}

function extractJsonText(geminiData) {
  const parts = geminiData?.candidates?.[0]?.content?.parts || [];
  const text = parts.map((p) => p?.text || '').join('').trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : text;
}

async function callGemini({ apiKey, model, parts, responseMimeType = 'application/json', temperature = 0.2 }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature,
        responseMimeType,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`Gemini API returned ${res.status}: ${errText.slice(0, 250)}`);
    err.status = res.status >= 400 && res.status < 500 ? 502 : 503;
    throw err;
  }

  return res.json();
}

const TRANSACTION_SCHEMA_PROMPT = (lang) =>
  `Return ONLY valid JSON with these exact keys:
{
  "type": "sale" | "expense",
  "title": string (short item/description in ${lang === 'ar' ? 'Arabic' : 'English'}),
  "partyName": string (customer or supplier name, or "" if unknown),
  "quantity": number (>= 1),
  "unitPrice": number (>= 0),
  "totalAmount": number (>= 0),
  "paidAmount": number (between 0 and totalAmount),
  "status": "paid" | "partial" | "credit",
  "category": string (short category label in ${lang === 'ar' ? 'Arabic' : 'English'}),
  "notes": string (short summary of extra line items or details, or "")
}
Rules:
- Convert Arabic-Indic digits (٠١٢٣٤٥٦٧٨٩) properly.
- Egyptian/Gulf slang: "بعت" = sale, "مصروف/اشتريت/شراء/مورد/شحن/إعلانات/إيجار" = expense, "آجل/على الحساب" = credit (paidAmount = 0), "دفع نص المبلغ" = partial (paidAmount = totalAmount / 2).
- Never invent negative numbers or markdown.`;

/**
 * Shared proxy handler used by both Cloudflare Workers and the local Node dev server.
 * Expects env: { GEMINI_API_KEY, GEMINI_MODEL?, APP_CLIENT_TOKEN?, ALLOWED_ORIGIN? }
 */
export async function handleProxyRequest(request, env = {}) {
  const origin = env.ALLOWED_ORIGIN || '*';

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }

  const url = new URL(request.url);
  if (request.method === 'GET' && (url.pathname === '/health' || url.pathname === '/')) {
    return jsonResponse(
      {
        ok: true,
        service: 'smart-merchant-gemini-proxy',
        model: env.GEMINI_MODEL || 'gemini-2.5-flash',
        configured: Boolean(env.GEMINI_API_KEY),
      },
      200,
      origin
    );
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, origin);
  }

  // Optional shared client secret to deter casual abuse
  if (env.APP_CLIENT_TOKEN) {
    const provided = request.headers.get('X-App-Secret') || '';
    if (provided !== env.APP_CLIENT_TOKEN) {
      return jsonResponse({ error: 'Unauthorized client token' }, 401, origin);
    }
  }

  if (!env.GEMINI_API_KEY) {
    return jsonResponse({ error: 'GEMINI_API_KEY is not configured on proxy server' }, 503, origin);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400, origin);
  }

  const lang = body?.lang === 'en' ? 'en' : 'ar';
  const task = body?.task || 'parse_transaction';
  const model = env.GEMINI_MODEL || 'gemini-2.5-flash';

  try {
    if (task === 'parse_transaction') {
      const text = String(body?.text || '').trim().slice(0, MAX_TEXT_LENGTH);
      if (!text) {
        return jsonResponse({ error: 'Missing text field' }, 400, origin);
      }

      const data = await callGemini({
        apiKey: env.GEMINI_API_KEY,
        model,
        parts: [
          {
            text: `You are a smart accounting assistant for small merchants in Egypt, MENA, and globally.\nParse the following merchant note into a structured ledger entry.\n${TRANSACTION_SCHEMA_PROMPT(lang)}\n\nInput note:\n"""${text}"""`,
          },
        ],
      });

      const parsed = JSON.parse(extractJsonText(data));
      return jsonResponse(sanitizeParsedEntry(parsed, text.slice(0, 40), lang), 200, origin);
    }

    if (task === 'scan_receipt') {
      const imageBase64 = String(body?.imageBase64 || '').replace(/^data:[^;]+;base64,/, '');
      const mimeType = String(body?.mimeType || 'image/jpeg').toLowerCase();

      if (!imageBase64) {
        return jsonResponse({ error: 'Missing imageBase64 field' }, 400, origin);
      }
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        return jsonResponse({ error: `Unsupported image mimeType: ${mimeType}` }, 400, origin);
      }
      if (imageBase64.length > MAX_IMAGE_BASE64_LENGTH) {
        return jsonResponse({ error: 'Receipt image too large (max ~4.5MB)' }, 413, origin);
      }

      const data = await callGemini({
        apiKey: env.GEMINI_API_KEY,
        model,
        parts: [
          {
            text: `You are an expert OCR accounting assistant for Arabic and English merchant receipts/invoices.\nExamine this receipt or supplier invoice photo and extract the main ledger transaction.\n- If it looks like a supplier purchase / utility bill / shipping receipt, set type="expense".\n- If it looks like a customer sale invoice issued by the shop, set type="sale".\n- Put the main grand total in totalAmount, store/supplier/customer name in partyName, and list key line items briefly in notes.\n${TRANSACTION_SCHEMA_PROMPT(lang)}`,
          },
          {
            inline_data: {
              mime_type: mimeType,
              data: imageBase64,
            },
          },
        ],
      });

      const parsed = JSON.parse(extractJsonText(data));
      return jsonResponse(
        sanitizeParsedEntry(parsed, lang === 'ar' ? 'فاتورة مصوّرة' : 'Scanned Receipt', lang),
        200,
        origin
      );
    }

    if (task === 'marketing_copy') {
      const productName = String(body?.productName || '').trim().slice(0, 120);
      const price = Math.max(0, Number(body?.price) || 0);
      const currency = String(body?.currency || 'EGP').slice(0, 8);
      const shopName = String(body?.shopName || '').trim().slice(0, 80);

      const prompt =
        lang === 'ar'
          ? `اكتب بوست تسويقي جذاب وقصير باللهجة المصرية المحترمة جاهز للنشر على فيسبوك وإنستجرام وواتساب.\nالمنتج: ${productName || 'منتج مميز'}\nالسعر: ${price} ${currency}\nاسم المتجر: ${shopName || 'متجرنا'}\nاستخدم إيموجي بسيطة ونداء واضح لاتخاذ إجراء (CTA) و3 هاشتاجات فقط. أعد النص جاهزاً بدون مقدمات.`
          : `Write a short, punchy, high-converting social media sales post for Facebook, Instagram, and WhatsApp.\nProduct: ${productName || 'Featured Product'}\nPrice: ${currency} ${price}\nShop: ${shopName || 'Our Store'}\nInclude tasteful emojis, a clear CTA, and 3 relevant hashtags. Return only the post text.`;

      const data = await callGemini({
        apiKey: env.GEMINI_API_KEY,
        model,
        responseMimeType: 'text/plain',
        temperature: 0.7,
        parts: [{ text: prompt }],
      });

      const text = (data?.candidates?.[0]?.content?.parts || [])
        .map((p) => p?.text || '')
        .join('')
        .trim();

      if (!text) {
        return jsonResponse({ error: 'Empty AI response' }, 502, origin);
      }

      return jsonResponse({ post: text }, 200, origin);
    }

    return jsonResponse({ error: `Unsupported task: ${task}` }, 400, origin);
  } catch (err) {
    const status = err?.status || 500;
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Internal proxy error' },
      status,
      origin
    );
  }
}

export default {
  async fetch(request, env) {
    return handleProxyRequest(request, env);
  },
};
