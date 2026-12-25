# Smart Merchant — Gemini Flash Backend Proxy

Proxy خفيف وآمن (بدون أي تبعيات خارجية) لحماية مفتاح `GEMINI_API_KEY` بحيث **لا يُوضع أبداً داخل تطبيق الموبايل**.

يدعم 3 مهام:
- `parse_transaction` — تحليل جمل البيع والمصروف والآجل (عربي مصري / فصحى / إنجليزي)
- `scan_receipt` — قراءة صور الفواتير والإيصالات واستخراج الإجمالي والتفاصيل بـ Gemini Vision
- `marketing_copy` — توليد بوست تسويقي جاهز لفيسبوك وإنستجرام وواتساب

## النشر المجاني على Cloudflare Workers (الأرخص والأسرع)
الباقة المجانية تعطي **100,000 طلب يومياً مجاناً**:

```bash
cd backend/gemini-proxy
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
# اختياري: لحماية الـ Proxy من أي استخدام خارج التطبيق
npx wrangler secret put APP_CLIENT_TOKEN
npx wrangler deploy
```

بعد النشر سيعطيك رابطاً مثل:
`https://smart-merchant-gemini-proxy.<your-name>.workers.dev`

ضعه في ملف `.env` الرئيسي للمشروع:
```env
EXPO_PUBLIC_AI_PROXY_URL=https://smart-merchant-gemini-proxy.<your-name>.workers.dev
EXPO_PUBLIC_AI_PROXY_TOKEN=<same-value-as-APP_CLIENT_TOKEN-if-set>
```

## التشغيل والتجربة محلياً (Node 22+)
```bash
cd backend/gemini-proxy
GEMINI_API_KEY=your_key_here npm run dev
```
ثم جرّب فحص الحالة:
`curl http://127.0.0.1:8787/health`
