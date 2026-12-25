# التاجر الذكي | Smart Merchant (MVP)

تطبيق موبايل (Android / iOS) مبني بـ **React Native (Expo) + TypeScript** يجمع بين:
1. **دفتر التاجر الذكي**: مبيعات، مصروفات، آجل/ديون، تذكير واتساب، وفواتير PDF.
2. **الإدخال الذكي بالـ AI**: اكتب العملية بالعامية المصرية أو العربية أو الإنجليزية (مع جاهزية لربط Gemini Flash API بأمان عبر Proxy + اختيار صورة الفاتورة).
3. **حاسبة التسعير والربح**: حساب التكلفة الحقيقية بعد الشحن والإعلانات والعمولات والمرتجعات، نقطة التعادل، سعر البيع المقترح، الربح الشهري، وتوليد بوست تسويقي جاهز.
4. **جاهز للربح**:
   - **AdMob Banner** (مخفي تلقائياً لمشتركي PRO) + **Rewarded Ad Flow** (+3 عمليات ذكاء اصطناعي مجانية).
   - **PRO Paywall** (اشتراك شهري/سنوي — جاهز للربط مع RevenueCat و Google Play Billing).
   - **ثنائي اللغة**: عربي (RTL) وإنجليزي (LTR) + 6 عملات (EGP, SAR, AED, KWD, USD, EUR).

## التشغيل السريع على موبايلك (مجاناً)
```bash
npm install
npx expo start
```
ثم امسح الـ QR Code بتطبيق **Expo Go** على Android أو iPhone.

## خطوات النشر والربح بأقل تكلفة
1. **حساب Google Play Console**: 25$ مرة واحدة مدى الحياة (ارفع APK / AAB من `eas build --platform android --profile production`).
2. **تفعيل إعلانات Google AdMob**:
   - ثبّت `react-native-google-mobile-ads`
   - بدّل الـ test IDs في [monetization.ts](src/services/monetization.ts) بأرقامك الحقيقية.
   - بدّل الـ placeholder داخل [AdBanner.tsx](src/components/AdBanner.tsx).
3. **تفعيل الاشتراكات (Google Play Billing)**:
   - اربط **RevenueCat** (`react-native-purchases`) — مجاني حتى 2,500$ إيرادات شهرية.
4. **تفعيل الذكاء الاصطناعي السحابي (Gemini Flash)**:
   - لا تضع API key داخل التطبيق أبداً!
   - الـ Proxy جاهز بالكامل داخل [`backend/gemini-proxy/`](backend/gemini-proxy/README.md) (يدعم `parse_transaction` و `scan_receipt` و `marketing_copy` مجاناً على **Cloudflare Workers** أو محلياً بـ Node).
   - بعد النشر، ضع الرابط والتوكن في `.env`:
     ```env
     EXPO_PUBLIC_AI_PROXY_URL=https://smart-merchant-gemini-proxy.<your-name>.workers.dev
     EXPO_PUBLIC_AI_PROXY_TOKEN=<optional-shared-token>
     ```

## بنية المشروع
- `src/screens/` — الشاشات الخمس (`Dashboard`, `Ledger`, `AiAssistant`, `Pricing`, `Settings`)
- `src/components/` — `AdBanner`, `PaywallModal`, `TransactionModal`, `InvoiceModal`
- `src/services/` — `storage`, `aiParser`, `pricingEngine`, `invoiceService`, `monetization`
- `src/i18n.ts` — ترجمة عربية/إنجليزية كاملة + تنسيق العملات
