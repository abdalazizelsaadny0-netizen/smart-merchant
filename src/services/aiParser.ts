import { CurrencyCode, Language, ParsedAIEntry, PaymentStatus, TransactionType } from '../types';
import { formatMoney } from '../i18n';

/** Converts Arabic-Indic digits (٠١٢٣٤٥٦٧٨٩) to Western digits (0123456789). */
function normalizeDigits(text: string): string {
  const map: Record<string, string> = {
    '٠': '0',
    '١': '1',
    '٢': '2',
    '٣': '3',
    '٤': '4',
    '٥': '5',
    '٦': '6',
    '٧': '7',
    '٨': '8',
    '٩': '9',
    '٫': '.',
  };
  return text.replace(/[٠-٩٫]/g, (ch) => map[ch] ?? ch);
}

/**
 * Smart offline Arabic & English merchant NLP parser.
 * Works immediately without API costs, and upgrades seamlessly to Gemini Flash
 * when EXPO_PUBLIC_AI_PROXY_URL is configured.
 */
export function parseMerchantTextLocal(raw: string, lang: Language): ParsedAIEntry {
  const cleaned = normalizeDigits(raw.trim());
  const lower = cleaned.toLowerCase();

  // 1. Detect transaction type (expense vs sale)
  const expenseKeywords = [
    'مصروف',
    'مصاريف',
    'صرفت',
    'دفعت',
    'شراء',
    'اشتريت',
    'شريت',
    'ايجار',
    'إيجار',
    'كهرباء',
    'مياه',
    'شحن',
    'اعلان',
    'إعلان',
    'اعلانات',
    'إعلانات',
    'بضاعة',
    'مورد',
    'راتب',
    'رواتب',
    'expense',
    'spent',
    'paid rent',
    'bought',
    'buy',
    'purchase',
    'supplier',
    'shipping',
    'ads',
    'bill',
    'salary',
    'rent',
  ];

  const saleKeywords = [
    'بعت',
    'بيع',
    'مبيع',
    'مبيعات',
    'طلب',
    'اوردر',
    'أوردر',
    'فاتورة بيع',
    'استلمت',
    'sold',
    'sale',
    'order',
    'invoiced',
  ];

  let type: TransactionType = 'sale';
  const hasExpense = expenseKeywords.some((k) => lower.includes(k));
  const hasSale = saleKeywords.some((k) => lower.includes(k));
  if (hasExpense && !hasSale) {
    type = 'expense';
  } else if (hasExpense && hasSale) {
    // If both appear, pick whichever starts earlier
    const firstExp = Math.min(...expenseKeywords.map((k) => (lower.indexOf(k) === -1 ? 9999 : lower.indexOf(k))));
    const firstSale = Math.min(...saleKeywords.map((k) => (lower.indexOf(k) === -1 ? 9999 : lower.indexOf(k))));
    type = firstExp < firstSale ? 'expense' : 'sale';
  }

  // 2. Extract numbers
  const numberMatches = [...cleaned.matchAll(/(\d+(?:\.\d+)?)/g)].map((m) => ({
    val: parseFloat(m[1]),
    index: m.index ?? 0,
    raw: m[1],
  }));

  let quantity = 1;
  let unitPrice = 0;
  let totalAmount = 0;

  // Look for explicit "بـ X" / "ب X" / "for X" / "at X"
  const priceMatch = cleaned.match(/(?:بـ|ب|سعر|for|at|@)\s*(\d+(?:\.\d+)?)/i);
  // Look for explicit paid amount: "مدفوع 2000" / "دفع 500" / "paid 500"
  const paidMatch = cleaned.match(/(?:مدفوع|دفع|سدد|استلمت|paid)\s*(\d+(?:\.\d+)?)/i);

  const paidExplicit = paidMatch ? parseFloat(paidMatch[1]) : null;
  const priceExplicit = priceMatch ? parseFloat(priceMatch[1]) : null;

  // Filter out the explicit paid number from qty/price heuristics
  const candidates = numberMatches.filter((n) => paidMatch === null || n.index !== (paidMatch.index ?? -1) + (paidMatch[0].indexOf(paidMatch[1])));

  if (priceExplicit !== null && candidates.length >= 2) {
    const qtyCandidate = candidates.find((n) => Math.abs(n.val - priceExplicit) > 0.0001 && n.val <= 500 && Number.isInteger(n.val));
    if (qtyCandidate) {
      quantity = qtyCandidate.val;
      unitPrice = priceExplicit;
      totalAmount = quantity * unitPrice;
    } else {
      unitPrice = priceExplicit;
      totalAmount = priceExplicit;
    }
  } else if (priceExplicit !== null) {
    unitPrice = priceExplicit;
    totalAmount = priceExplicit;
  } else if (candidates.length >= 2) {
    const first = candidates[0].val;
    const second = candidates[1].val;
    if (first <= 100 && Number.isInteger(first) && second > first) {
      quantity = first;
      unitPrice = second;
      totalAmount = quantity * unitPrice;
    } else {
      totalAmount = first;
      unitPrice = first;
    }
  } else if (candidates.length === 1) {
    unitPrice = candidates[0].val;
    totalAmount = candidates[0].val;
  }

  // 3. Detect payment status & paidAmount
  let status: PaymentStatus = 'paid';
  let paidAmount = totalAmount;

  const isHalf = lower.includes('نص') || lower.includes('نصف') || lower.includes('half');
  const isCredit =
    lower.includes('آجل') ||
    lower.includes('اجل') ||
    lower.includes('دين') ||
    lower.includes('شكك') ||
    lower.includes('على الحساب') ||
    lower.includes('credit') ||
    lower.includes('unpaid') ||
    lower.includes('later');

  if (isHalf && totalAmount > 0) {
    status = 'partial';
    paidAmount = Math.round((totalAmount / 2) * 100) / 100;
  } else if (paidExplicit !== null && totalAmount > 0) {
    if (paidExplicit <= 0) {
      status = 'credit';
      paidAmount = 0;
    } else if (paidExplicit < totalAmount) {
      status = 'partial';
      paidAmount = paidExplicit;
    } else {
      // Edge case: e.g., "bought goods 3500 paid 2000" already matched above; if equal, paid
      status = 'paid';
      paidAmount = totalAmount;
    }
  } else if (isCredit) {
    status = 'credit';
    paidAmount = 0;
  }

  // Handle "paid 0" or "مش مدفوع"
  if (lower.includes('مش مدفوع') || lower.includes('لم يدفع') || lower.includes('بدون دفع')) {
    status = 'credit';
    paidAmount = 0;
  }

  // 4. Extract party name (customer or supplier)
  let partyName = '';
  const partyAr = cleaned.match(/(?:لـ|ل|إلى|الى|عند|من المورد|المورد|من)\s+([\u0600-\u06FFa-zA-Z]{2,20})/);
  const partyEn = cleaned.match(/(?:to|from|client|customer|supplier)\s+([a-zA-Z\u0600-\u06FF]{2,20})/i);
  const candidateParty = partyAr?.[1] || partyEn?.[1] || '';
  const stopWords = ['المورد', 'العميل', 'نص', 'نصف', 'آجل', 'اجل', 'كاش', 'مدفوع', 'cash', 'half', 'credit', 'each'];
  if (candidateParty && !stopWords.includes(candidateParty.toLowerCase())) {
    partyName = candidateParty;
  }

  // 5. Infer category
  let category = type === 'sale' ? (lang === 'ar' ? 'مبيعات عامة' : 'General Sales') : lang === 'ar' ? 'مصروفات عامة' : 'General Expense';
  if (lower.includes('شحن') || lower.includes('توصيل') || lower.includes('shipping')) {
    category = lang === 'ar' ? 'شحن وتوصيل' : 'Shipping';
  } else if (lower.includes('اعلان') || lower.includes('إعلان') || lower.includes('ads') || lower.includes('تسويق')) {
    category = lang === 'ar' ? 'إعلانات وتسويق' : 'Ads & Marketing';
  } else if (lower.includes('ايجار') || lower.includes('إيجار') || lower.includes('كهرباء') || lower.includes('rent') || lower.includes('bill')) {
    category = lang === 'ar' ? 'إيجار وفواتير' : 'Rent & Bills';
  } else if (lower.includes('بضاعة') || lower.includes('مورد') || lower.includes('inventory') || lower.includes('supplier')) {
    category = lang === 'ar' ? 'بضاعة وموردين' : 'Inventory';
  } else if (lower.includes('تيشيرت') || lower.includes('هودي') || lower.includes('ملابس') || lower.includes('shirt') || lower.includes('jacket')) {
    category = lang === 'ar' ? 'ملابس' : 'Clothing';
  } else if (lower.includes('ساعة') || lower.includes('موبايل') || lower.includes('سماعة') || lower.includes('watch') || lower.includes('phone')) {
    category = lang === 'ar' ? 'إلكترونيات' : 'Electronics';
  }

  // 6. Build concise item title
  let title = cleaned
    .replace(/(?:بعت|بيع|مصروف|مصاريف|شراء|اشتريت|sold|bought|expense|spent)/gi, '')
    .replace(/(?:مدفوع|دفع|سدد|paid)\s*\d+(?:\.\d+)?/gi, '')
    .replace(/(?:ودفع|دفع)?\s*(?:نص|نصف)\s*(?:المبلغ)?/gi, '')
    .replace(/(?:لـ|إلى|الى|عند|من المورد|to|from)\s+[\u0600-\u06FFa-zA-Z]{2,20}/gi, '')
    .replace(/(?:بـ|سعر|for|at|@)\s*\d+(?:\.\d+)?/gi, '')
    .replace(/(?:جنيه|ج\.م|ريال|درهم|دولار|egp|sar|aed|usd|آجل|اجل|كاش|credit|cash|each|المبلغ|paid half)/gi, '')
    .replace(/\d+(?:\.\d+)?/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!title) {
    title =
      type === 'sale'
        ? lang === 'ar'
          ? 'عملية بيع'
          : 'Sale Entry'
        : lang === 'ar'
          ? 'مصروف'
          : 'Expense Entry';
  }

  return {
    type,
    title: title.slice(0, 48),
    partyName,
    quantity,
    unitPrice,
    totalAmount,
    paidAmount,
    status,
    category,
    confidence: totalAmount > 0 ? 'high' : 'medium',
    rawInput: raw,
    engine: 'local',
  };
}

const DEFAULT_AI_PROXY_URL = 'https://smart-merchant-ai.abdalazizelsaadny0.workers.dev';

function getProxyConfig(): { url: string; token: string } {
  return {
    url: (process.env.EXPO_PUBLIC_AI_PROXY_URL || DEFAULT_AI_PROXY_URL).trim(),
    token: (process.env.EXPO_PUBLIC_AI_PROXY_TOKEN || '').trim(),
  };
}

export function isCloudAiConfigured(): boolean {
  return getProxyConfig().url.length > 0;
}

function buildProxyHeaders(token: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['X-App-Secret'] = token;
  return headers;
}

function normalizeCloudEntry(data: Record<string, unknown>, rawInput: string, lang: Language): ParsedAIEntry {
  const totalAmount = Math.max(0, Number(data.totalAmount) || 0);
  const quantity = Math.max(1, Number(data.quantity) || 1);
  const unitPrice = Math.max(0, Number(data.unitPrice) || totalAmount / quantity);
  const paidAmount =
    data.paidAmount === undefined || data.paidAmount === null
      ? totalAmount
      : Math.max(0, Math.min(totalAmount, Number(data.paidAmount) || 0));

  const status: PaymentStatus =
    data.status === 'credit' || (totalAmount > 0 && paidAmount <= 0)
      ? 'credit'
      : data.status === 'partial' || (paidAmount > 0 && paidAmount < totalAmount)
        ? 'partial'
        : 'paid';

  return {
    type: data.type === 'expense' ? 'expense' : 'sale',
    title: String(data.title || rawInput.slice(0, 40)),
    partyName: String(data.partyName || ''),
    quantity,
    unitPrice,
    totalAmount,
    paidAmount,
    status,
    category: String(data.category || (lang === 'ar' ? 'مبيعات عامة' : 'General')),
    confidence: totalAmount > 0 ? 'high' : 'medium',
    rawInput: data.notes ? `${rawInput} — ${String(data.notes)}` : rawInput,
    engine: 'cloud',
  };
}

/**
 * Tries the optional secure cloud Gemini Flash proxy first; falls back seamlessly
 * to the local offline parser so the app always works even without internet/keys.
 */
export async function parseMerchantTextWithAI(raw: string, lang: Language): Promise<ParsedAIEntry> {
  const { url, token } = getProxyConfig();
  if (url) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: buildProxyHeaders(token),
        body: JSON.stringify({ text: raw, lang, task: 'parse_transaction' }),
      });
      if (response.ok) {
        const data = (await response.json()) as Record<string, unknown>;
        if (typeof data?.totalAmount === 'number') {
          return normalizeCloudEntry(data, raw, lang);
        }
      }
    } catch {
      // Graceful offline fallback
    }
  }

  return parseMerchantTextLocal(raw, lang);
}

export type ReceiptScanResult =
  | { status: 'ok'; entry: ParsedAIEntry }
  | { status: 'unconfigured' }
  | { status: 'error' };

/**
 * Sends a receipt/invoice image (base64) to the secure Gemini Flash Vision proxy.
 */
export async function scanReceiptWithAI(
  imageBase64: string,
  mimeType: string,
  lang: Language
): Promise<ReceiptScanResult> {
  const { url, token } = getProxyConfig();
  if (!url) {
    return { status: 'unconfigured' };
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: buildProxyHeaders(token),
      body: JSON.stringify({
        task: 'scan_receipt',
        imageBase64,
        mimeType: mimeType || 'image/jpeg',
        lang,
      }),
    });
    if (!response.ok) {
      return { status: 'error' };
    }
    const data = (await response.json()) as Record<string, unknown>;
    if (typeof data?.totalAmount !== 'number') {
      return { status: 'error' };
    }
    return {
      status: 'ok',
      entry: normalizeCloudEntry(
        data,
        lang === 'ar' ? 'فاتورة مصوّرة' : 'Scanned Receipt',
        lang
      ),
    };
  } catch {
    return { status: 'error' };
  }
}

/** Generates ready-to-post Arabic/English marketing copy from Pricing Calculator inputs (offline fallback). */
export function generateMarketingCopy(
  productName: string,
  price: number,
  currency: CurrencyCode,
  shopName: string,
  lang: Language
): string {
  const name = productName.trim() || (lang === 'ar' ? 'منتجنا المميز' : 'our featured product');
  const priceText = formatMoney(price, currency, lang);
  const store = shopName.trim() || (lang === 'ar' ? 'متجرنا' : 'our store');

  if (lang === 'ar') {
    return [
      `🔥 عرض جديد من ${store}!`,
      ``,
      `✨ ${name} وصل الآن بجودة ممتازة وسعر منافس جداً.`,
      `💰 السعر: ${priceText} فقط!`,
      `🚚 توصيل سريع لحد باب البيت والدفع عند الاستلام (حسب المنطقة).`,
      ``,
      `📩 ابعتلنا رسالة الآن أو علّق بـ "تم" للحجز قبل نفاد الكمية!`,
      `#عروض #تسوق #${name.replace(/\s+/g, '_')}`,
    ].join('\n');
  }

  return [
    `🔥 New Arrival at ${store}!`,
    ``,
    `✨ Upgrade your day with ${name} — top quality at a fair price.`,
    `💰 Only ${priceText}!`,
    `🚚 Fast delivery available. Limited stock.`,
    ``,
    `📩 DM us now or reply "ORDER" to reserve yours today!`,
    `#Deals #ShopNow #${name.replace(/\s+/g, '')}`,
  ].join('\n');
}

/** Calls Gemini Flash proxy for custom marketing copy, falling back cleanly to the offline template. */
export async function generateMarketingCopyWithAI(
  productName: string,
  price: number,
  currency: CurrencyCode,
  shopName: string,
  lang: Language
): Promise<string> {
  const { url, token } = getProxyConfig();
  if (url) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: buildProxyHeaders(token),
        body: JSON.stringify({
          task: 'marketing_copy',
          productName,
          price,
          currency,
          shopName,
          lang,
        }),
      });
      if (response.ok) {
        const data = (await response.json()) as { post?: string };
        if (data?.post && data.post.trim().length > 0) {
          return data.post.trim();
        }
      }
    } catch {
      // Fallback to instant offline template
    }
  }
  return generateMarketingCopy(productName, price, currency, shopName, lang);
}
